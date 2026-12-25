import { it, expect } from 'vitest';
import request from 'supertest';
import {
  models,
  Inventory,
  Movement,
  Reservation,
} from '../src/modules/stock/model.js';
import { sweep } from '../src/modules/stock/service.js';
export function stockTests(context) {
  it('enforces pricing limits, expiry order, atomic reservations and transfer custody', async () => {
    const { app, first, second, adminToken, managerToken } = context();
    await Promise.all(Object.values(models).map((m) => m.init()));
    async function call(
      path,
      body,
      token = adminToken,
      status,
      method = body ? 'post' : 'get',
    ) {
      const r = await request(app)[method]('/api/v1/' + path)
        .auth(token, { type: 'bearer' })
        .send(body);
      expect(r.status, path + JSON.stringify(r.body.error)).toBe(
        status ?? (method === 'post' ? 201 : 200),
      );
      return r.body.data;
    }
    const patch = (path, b, t, status) => call(path, b, t, status, 'patch');
    const category = await call('categories', { name: 'Soda' });
    await call('categories', { name: 'Juice' }, managerToken, 403);
    const product = await call('products', {
      categoryId: category._id,
      name: 'Orange',
    });
    const variant = {
      productId: product._id,
      sku: 'OR-50',
      sizeMl: 500,
      packaging: 'CARTON',
      unitsPerPack: 12,
      minPacks: 1,
      lowStock: 3,
      returnable: false,
    };
    const variantId = (await call('variants', variant))._id;
    await call('variants', variant, adminToken, 409);
    const band = { variantId, tier: 'RETAIL' };
    await call('price-bands', { ...band, minKobo: 100, maxKobo: 200 });
    const price = { ...band, branchId: first, minPacks: 1, priceKobo: 150 };
    await call('prices', price, managerToken);
    await call('prices', { ...price, branchId: second }, managerToken, 403);
    await call('prices', { ...price, priceKobo: 90 }, managerToken, 409);
    const exception = await call(
      'prices',
      { ...price, priceKobo: 90, exception: true },
      managerToken,
    );
    const url =
      'prices/quote?variantId=' +
      variantId +
      '&branchId=' +
      first +
      '&tier=RETAIL&packs=1';
    expect((await call(url)).priceKobo).toBe(150);
    await patch('prices/' + exception._id, { action: 'approve' });
    expect((await call(url)).priceKobo).toBe(90);
    const store = async (branchId) =>
      (
        await call('warehouses', {
          branchId,
          name: 'Depot',
          address: '12 Market Road',
          code: 'D2',
        })
      )._id;
    const warehouseId = await store(first),
      toWarehouseId = await store(second);
    for (const days of [50, 10]) {
      const batch = await call('production-batches', {
        variantId,
        warehouseId,
        number: 'LOT' + days,
        quantity: 12,
        manufacturedAt: new Date().toISOString(),
        expiresAt: new Date(Date.now() + days * 86400000).toISOString(),
      });
      const inspect = {
        approved: 10,
        rejected: 1,
        quarantined: 1,
        notes: 'Sample',
      };
      const path = 'production-batches/' + batch._id;
      await patch(path, { ...inspect, approved: 11 }, adminToken, 409);
      await patch(path, inspect);
      await patch(path, inspect, adminToken, 409);
    }
    const reserve = { variantId, branchId: first, quantity: 21, minutes: 10 };
    await call('stock-reservations', reserve, adminToken, 409);
    expect(await Movement.countDocuments()).toBe(2);
    const race = await Promise.all(
      [1, 2].map(() =>
        request(app)
          .post('/api/v1/stock-reservations')
          .auth(adminToken, { type: 'bearer' })
          .send({ ...reserve, quantity: 12 }),
      ),
    );
    expect(race.map((r) => r.status).sort()).toEqual([201, 409]);
    const [early, late] = await Inventory.find().sort('expiresAt');
    expect([early.reserved, late.reserved]).toEqual([10, 2]);
    await Reservation.updateMany({}, { $set: { expiresAt: new Date(0) } });
    await sweep();
    await sweep();
    expect((await Inventory.findById(early._id)).available).toBe(10);
    const transfer = await call(
      'stock-transfers',
      { inventoryId: early._id, toWarehouseId, quantity: 4 },
      managerToken,
    );
    const path = 'stock-transfers/' + transfer._id;
    await patch(path, { action: 'approve' }, managerToken, 403);
    await patch(path, { action: 'approve' });
    await patch(path, { action: 'dispatch' }, managerToken);
    await patch(path, { action: 'receive' }, managerToken, 403);
    await patch(path, { action: 'receive' });
    await patch(path, { action: 'receive' }, adminToken, 409);
    expect((await call('inventory', undefined, managerToken)).length).toBe(2);
    expect(
      (await Inventory.findOne({ warehouseId: toWarehouseId })).available,
    ).toBe(4);
    const count = await call(
      'stock-counts',
      { inventoryId: early._id, counted: 5, reason: 'Cycle count' },
      managerToken,
    );
    await patch('stock-counts/' + count._id, { action: 'approve' });
    expect((await Inventory.findById(early._id)).available).toBe(5);

    const damage = await call(
      'stock-counts',
      {
        inventoryId: early._id,
        counted: 3,
        condition: 'DAMAGED',
        reason: 'Broken bottles',
      },
      managerToken,
    );
    await patch('stock-counts/' + damage._id, { action: 'approve' });
    expect((await Inventory.findById(early._id)).damaged).toBe(2);
    expect(
      (await call('inventory?alert=low', undefined, managerToken)).length,
    ).toBe(1);
    await Inventory.updateOne({ _id: early._id }, { expiresAt: new Date(0) });
    await sweep();
    await sweep();
    expect((await Inventory.findById(early._id)).expired).toBe(3);
    expect(await Movement.countDocuments({ action: 'EXPIRED' })).toBe(1);
    await call('price-bands', { ...band, minKobo: 110, maxKobo: 200 });
    await call(url, undefined, adminToken, 409);
  }, 60000);
}
