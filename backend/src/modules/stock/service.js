import mongoose from 'mongoose';
import {
  models,
  Category,
  Product,
  Variant,
  Band,
  Price,
  Batch,
  Inventory,
  Movement,
  Reservation,
  Transfer,
  Count,
} from './model.js';
import {
  Branch,
  Warehouse,
  AuditLog,
} from '../organization/organization.model.js';
import { canAccessBranch, hasPermission } from '../identity/permissions.js';
import { AppError } from '../../utils/errors.js';
export function check(ok, message = 'Invalid state transition', status = 409) {
  if (!ok)
    throw new AppError(
      status,
      status === 403 ? 'FORBIDDEN' : 'STOCK_RULE',
      message,
    );
}
export function scope(actor, id) {
  check(canAccessBranch(actor, String(id)), 'Branch outside your scope', 403);
}
async function find(model, filter, session) {
  const doc = await model.findOne(filter).session(session);
  check(doc, 'Record missing or inactive', 404);
  return doc;
}
async function warehouse(id, s) {
  const w = await find(Warehouse, { _id: id, active: true }, s);
  await find(Branch, { _id: w.branchId, active: true }, s);
  return w;
}
async function eligible(id, s) {
  const v = await find(Variant, { _id: id, active: true }, s);
  const p = await find(Product, { _id: v.productId, active: true }, s);
  await find(Category, { _id: p.categoryId, active: true }, s);
  return v;
}
export async function effective({ variantId, branchId, tier, packs }, s) {
  const v = await eligible(variantId, s);
  check(packs >= v.minPacks, 'Below product minimum');
  await find(Branch, { _id: branchId, active: true }, s);
  const band = await find(Band, { variantId, tier }, s);
  const prices = await Price.find({
    variantId,
    branchId,
    tier,
    startsAt: { $lte: new Date() },
    minPacks: { $lte: packs },
    status: 'APPROVED',
    bandRevision: band.revision,
  })
    .sort({ minPacks: 1, startsAt: -1, _id: -1 })
    .session(s);
  const levels = new Map();
  for (const p of prices)
    if (!levels.has(p.minPacks)) levels.set(p.minPacks, p);
  check(levels.size, 'No effective price');
  const rule = [...levels.values()].reduce((a, b) =>
    a.priceKobo <= b.priceKobo ? a : b,
  );
  return {
    priceKobo: rule.priceKobo,
    ruleId: rule._id,
    unitsPerPack: v.unitsPerPack,
    currency: 'NGN',
  };
}
async function pricing(kind, b, a, s) {
  const { variantId, tier } = b;
  await eligible(variantId, s);
  if (kind === 'price-bands')
    return Band.findOneAndUpdate(
      { variantId, tier },
      { $set: b, $inc: { revision: 1 } },
      { new: true, upsert: true, session: s },
    );
  scope(a, b.branchId);
  await find(Branch, { _id: b.branchId, active: true }, s);
  const band = await find(Band, { variantId, tier }, s);
  const outside = b.priceKobo < band.minKobo || b.priceKobo > band.maxKobo;
  check(!outside || b.exception, 'Outside HQ limits. Request an exception.');
  return new Price({
    ...b,
    requestedBy: a.id,
    bandRevision: band.revision,
    status: outside ? 'PENDING' : 'APPROVED',
    startsAt: b.startsAt ?? new Date(),
  }).save({ session: s });
}
export function lotOf({ branchId, warehouseId, variantId, batchId }) {
  return { branchId, warehouseId, variantId, batchId };
}
async function move(s, a, lot, delta, action, reference) {
  const filter = { _id: lot._id };
  for (const [k, n] of Object.entries(delta))
    filter[k] = n < 0 ? { $gte: -n } : { $lte: Number.MAX_SAFE_INTEGER - n };
  const changed = await Inventory.findOneAndUpdate(
    filter,
    { $inc: delta },
    { new: true, session: s },
  );
  check(changed, 'Insufficient stock or invalid balance');
  await new Movement({
    ...lotOf(lot),
    inventoryId: lot._id,
    actorId: a?.id,
    delta,
    action,
    reference,
  }).save({ session: s });
  return changed;
}
async function receive(s, a, wh, batch, delta, action, reference) {
  const lot = await Inventory.findOneAndUpdate(
    { warehouseId: wh._id, batchId: batch._id },
    {
      $setOnInsert: {
        branchId: wh.branchId,
        variantId: batch.variantId,
        expiresAt: batch.expiresAt,
      },
    },
    { upsert: true, new: true, session: s },
  );
  await move(s, a, lot, delta, action, reference);
}
async function inspect(doc, b, a, s) {
  check(
    doc.status === 'PENDING' && doc.expiresAt > new Date(),
    'Batch unavailable for inspection',
  );
  check(
    b.approved + b.rejected + b.quarantined === doc.quantity,
    'Inspection totals must match production',
  );
  const wh = await warehouse(doc.warehouseId, s);
  await receive(
    s,
    a,
    wh,
    doc,
    { available: b.approved, quarantined: b.quarantined },
    'INSPECTED',
    doc._id,
  );
  doc.set({ ...b, inspector: a.id, status: 'INSPECTED' });
}
async function reserve(b, a, s) {
  scope(a, b.branchId);
  await eligible(b.variantId, s);
  await find(Branch, { _id: b.branchId, active: true }, s);
  const ids = await Warehouse.find({ branchId: b.branchId, active: true })
    .session(s)
    .distinct('_id');
  const lots = await Inventory.find({
    branchId: b.branchId,
    warehouseId: { $in: ids },
    variantId: b.variantId,
    expiresAt: { $gt: new Date() },
    available: { $gt: 0 },
  })
    .sort({ expiresAt: 1, _id: 1 })
    .session(s);
  let left = b.quantity;
  const r = new Reservation({
    ...b,
    status: 'HELD',
    expiresAt: new Date(Date.now() + b.minutes * 60000),
  });
  for (const lot of lots) {
    const n = Math.min(left, lot.available);
    await move(s, a, lot, { available: -n, reserved: n }, 'RESERVED', r._id);
    if (lot.expiresAt < r.expiresAt) r.expiresAt = lot.expiresAt;
    r.lines.push({ inventoryId: lot._id, quantity: n });
    left -= n;
    if (!left) break;
  }
  check(!left, 'Insufficient eligible stock');
  return r.save({ session: s });
}
async function release(r, a, s) {
  check(r.status === 'HELD');
  for (const line of r.lines) {
    const lot = await find(Inventory, { _id: line.inventoryId }, s);
    await move(
      s,
      a,
      lot,
      {
        reserved: -line.quantity,
        [lot.expiresAt <= new Date() ? 'expired' : 'available']: line.quantity,
      },
      'RELEASED',
      r._id,
    );
  }
  r.status = a ? 'RELEASED' : 'EXPIRED';
}
async function request(kind, b, a, s) {
  const lot = await find(Inventory, { _id: b.inventoryId }, s);
  scope(a, lot.branchId);
  await warehouse(lot.warehouseId, s);
  check(lot.expiresAt > new Date(), 'Expired stock');
  const fields = { ...lotOf(lot), ...b, status: 'PENDING', requestedBy: a.id };
  if (kind === 'stock-counts' && b.condition !== 'COUNT')
    check(
      b.counted < lot.available,
      'Enter remaining available units after removal',
    );
  if (kind === 'stock-counts')
    return new Count({ ...fields, expected: lot.available }).save({
      session: s,
    });
  const dest = await warehouse(b.toWarehouseId, s);
  check(
    !dest._id.equals(lot.warehouseId) && b.quantity <= lot.available,
    'Choose another warehouse and an available quantity',
  );
  return new Transfer({ ...fields, toBranchId: dest.branchId }).save({
    session: s,
  });
}
async function decide(doc, action, a, s) {
  const isTransfer = doc instanceof Transfer;
  scope(a, action === 'receive' && isTransfer ? doc.toBranchId : doc.branchId);
  if (action === 'release' && doc instanceof Reservation)
    return release(doc, a, s);
  if (['approve', 'reject'].includes(action) && !(doc instanceof Reservation)) {
    check(
      hasPermission(
        a,
        doc instanceof Price ? 'price:approve' : 'stock:approve',
      ),
      'Approval permission required',
      403,
    );
    check(doc.status === 'PENDING');
    check(
      String(doc.requestedBy) !== a.id,
      'A different employee must review this request',
      403,
    );
    doc.approvedBy = a.id;
    doc.status = action === 'approve' ? 'APPROVED' : 'REJECTED';
    if (action === 'reject') return;
    if (doc instanceof Price) {
      await find(
        Band,
        {
          variantId: doc.variantId,
          tier: doc.tier,
          revision: doc.bandRevision,
        },
        s,
      );
      return;
    }
    if (doc instanceof Count) {
      const lot = await find(Inventory, { _id: doc.inventoryId }, s);
      check(
        lot.available === doc.expected && lot.expiresAt > new Date(),
        'Stock changed. Recount required',
      );
      const delta = { available: doc.counted - doc.expected };
      if (doc.condition === 'DAMAGED') delta.damaged = -delta.available;
      if (doc.condition === 'QUARANTINED') delta.quarantined = -delta.available;
      await move(s, a, lot, delta, 'COUNT_ADJUSTMENT', doc._id);
    }
    return;
  }
  check(isTransfer && hasPermission(a, 'stock:write'));
  const lot = await find(Inventory, { _id: doc.inventoryId }, s);
  const wh = await warehouse(doc.toWarehouseId, s);
  const n = doc.quantity;
  if (action === 'dispatch' && doc.status === 'APPROVED') {
    await warehouse(doc.warehouseId, s);
    check(lot.expiresAt > new Date(), 'Expired stock');
    await move(s, a, lot, { available: -n, inTransit: n }, 'DISPATCH', doc._id);
    doc.status = 'IN_TRANSIT';
    return;
  }
  check(action === 'receive' && doc.status === 'IN_TRANSIT');
  await move(s, a, lot, { inTransit: -n }, 'TRANSFER_OUT', doc._id);
  await receive(
    s,
    a,
    wh,
    await find(Batch, { _id: doc.batchId }, s),
    { [lot.expiresAt > new Date() ? 'available' : 'expired']: n },
    'TRANSFER_IN',
    doc._id,
  );
  doc.status = 'RECEIVED';
}
export async function write(kind, b, a, id) {
  return mongoose.connection.transaction(async (s) => {
    const Model = models[kind];
    let doc;
    if (id) {
      doc = await find(Model, { _id: id }, s);
      if (kind === 'production-batches') {
        scope(a, doc.branchId);
        await inspect(doc, b, a, s);
      } else if (b.action) await decide(doc, b.action, a, s);
      else doc.set(b);
      await doc.save({ session: s });
    } else if (kind === 'production-batches') {
      const wh = await warehouse(b.warehouseId, s);
      scope(a, wh.branchId);
      await eligible(b.variantId, s);
      doc = await new Batch({
        ...b,
        branchId: wh.branchId,
        status: 'PENDING',
      }).save({ session: s });
    } else if (['prices', 'price-bands'].includes(kind))
      doc = await pricing(kind, b, a, s);
    else if (kind === 'stock-reservations') doc = await reserve(b, a, s);
    else if (['stock-transfers', 'stock-counts'].includes(kind))
      doc = await request(kind, b, a, s);
    else {
      if (kind === 'products')
        await find(Category, { _id: b.categoryId, active: true }, s);
      if (kind === 'variants')
        await find(Product, { _id: b.productId, active: true }, s);
      doc = await new Model(b).save({ session: s });
    }
    await new AuditLog({
      actorId: a.id,
      resourceId: String(doc._id),
      action: kind + '.' + (b.action ?? (id ? 'updated' : 'created')),
      changes: b,
    }).save({ session: s });
    return doc;
  });
}
export async function sweep() {
  const now = new Date();
  for (const { _id } of await Reservation.find({
    status: 'HELD',
    expiresAt: { $lte: now },
  })
    .limit(100)
    .select('_id')) {
    await mongoose.connection.transaction(async (s) => {
      const r = await Reservation.findOne({ _id, status: 'HELD' }).session(s);
      if (r) {
        await release(r, null, s);
        await r.save({ session: s });
      }
    });
  }
  for (const { _id } of await Inventory.find({
    expiresAt: { $lte: now },
    available: { $gt: 0 },
  })
    .limit(100)
    .select('_id')) {
    await mongoose.connection.transaction(async (s) => {
      const lot = await Inventory.findById(_id).session(s);
      if (lot?.available)
        await move(
          s,
          null,
          lot,
          { available: -lot.available, expired: lot.available },
          'EXPIRED',
          lot.batchId,
        );
    });
  }
}
