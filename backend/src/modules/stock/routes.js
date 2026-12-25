import { Warehouse } from '../organization/organization.model.js';
import { Router } from 'express';
import { authorize, authenticate } from '../../middleware/auth.js';
import {
  branchFilter,
  searchFilter,
} from '../organization/organization.repository.js';
import { models, Inventory, Variant } from './model.js';
import {
  create,
  updates,
  inspection,
  decision,
  query,
  id,
  quote,
} from './validation.js';
import { write, effective, scope } from './service.js';
export const policy = {
  categories: ['catalogue:read', 'catalogue:write', 'catalogue:write'],
  products: ['catalogue:read', 'catalogue:write', 'catalogue:write'],
  variants: ['catalogue:read', 'catalogue:write', 'catalogue:write'],
  'price-bands': ['price:read', 'band:write'],
  prices: ['price:read', 'price:write', 'price:approve'],
  'production-batches': ['stock:read', 'batch:write', 'batch:inspect'],
  inventory: ['stock:read'],
  'stock-movements': ['stock:read'],
  'stock-reservations': ['stock:read', 'reserve:write', 'reserve:write'],
  'stock-counts': ['stock:read', 'stock:write', 'stock:approve'],
  'stock-transfers': ['stock:read', 'stock:write', 'stock:write'],
};
export function stockRoutes(config) {
  const router = Router();
  router.use(
    Object.keys(models).map((k) => '/' + k),
    authenticate(config),
  );
  router.get(
    '/stock-transfers/destinations',
    authorize('stock:read'),
    async (req, res) => {
      const { page, limit } = query.parse(req.query);
      const filter = { active: true };
      const data = await Warehouse.find(filter)
        .select('name code')
        .sort({ _id: 1 })
        .skip((page - 1) * limit)
        .limit(limit)
        .lean();
      res.json({
        data,
        meta: { page, limit, total: await Warehouse.countDocuments(filter) },
      });
    },
  );
  router.get('/prices/quote', authorize('price:read'), async (req, res) => {
    const q = quote.parse(req.query);
    scope(res.locals.actor, q.branchId);
    res.json({ data: await effective(q, null) });
  });
  for (const [kind, Model] of Object.entries(models)) {
    const [read, post, patch] = policy[kind],
      path = '/' + kind;
    router.get(path, authorize(read), async (req, res) => {
      const q = query.parse(req.query),
        a = res.locals.actor;
      const filter = {};
      if (Model.schema.path('branchId')) {
        if (q.branchId) scope(a, q.branchId);
        const by = (key) =>
          q.branchId ? { [key]: q.branchId } : branchFilter(a, key);
        if (kind === 'stock-transfers')
          filter.$or = [by('branchId'), by('toBranchId')];
        else Object.assign(filter, by('branchId'));
      }
      if (q.variantId && Model.schema.path('variantId'))
        filter.variantId = q.variantId;
      if (q.warehouseId && Model.schema.path('warehouseId'))
        filter.warehouseId = q.warehouseId;
      if (q.search) {
        const key = ['name', 'sku', 'number', 'action', 'status'].find((k) =>
          Model.schema.path(k),
        );
        if (key) filter[key] = searchFilter(q.search).name;
      }
      if (Model === Inventory && q.alert === 'expiry')
        filter.expiresAt = { $lte: new Date(Date.now() + 30 * 86400000) };
      if (Model === Inventory && q.alert === 'low') {
        const limits = await Variant.find({ active: true }).select('lowStock');
        filter.$or = limits.map((v) => ({
          variantId: v._id,
          available: { $lte: v.lowStock },
        }));
        if (!limits.length) {
          delete filter.$or;
          filter._id = null;
        }
      }
      const [data, total] = await Promise.all([
        Model.find(filter)
          .sort({ createdAt: -1, _id: -1 })
          .skip((q.page - 1) * q.limit)
          .limit(q.limit)
          .lean(),
        Model.countDocuments(filter),
      ]);
      res.json({ data, meta: { page: q.page, limit: q.limit, total } });
    });
    if (post)
      router.post(path, authorize(post), async (req, res) =>
        res
          .status(201)
          .json({
            data: await write(
              kind,
              create[kind].parse(req.body),
              res.locals.actor,
            ),
          }),
      );
    if (patch)
      router.patch(path + '/:id', authorize(patch), async (req, res) => {
        const schema =
          updates[kind] ??
          (kind === 'production-batches' ? inspection : decision);
        res.json({
          data: await write(
            kind,
            schema.parse(req.body),
            res.locals.actor,
            id.parse(req.params.id),
          ),
        });
      });
  }
  return router;
}
