import { Router } from 'express';
import { authenticate, authorize } from '../../middleware/auth.js';
import { OrganizationService } from './organization.service.js';
import {
  branchSchema,
  organizationSchema,
  warehouseSchema,
  listSchema,
} from './organization.validation.js';
import { objectId, employeeSchema } from '../identity/identity.validation.js';
import { Organization, AuditLog } from './organization.model.js';
import { User, Role, Permission } from '../identity/identity.model.js';
import { globalRoles } from '../identity/permissions.js';
import { searchFilter } from './organization.repository.js';
export function organizationRoutes(config) {
  const router = Router(),
    service = new OrganizationService();
  router.use(authenticate(config));
  router.get(
    '/organizations',
    authorize('organization:read'),
    async (_req, res) =>
      res.json({ data: await Organization.findOne({ key: 'primary' }) }),
  );
  router.put(
    '/organizations',
    authorize('organization:write'),
    async (req, res) =>
      res.json({
        data: await service.saveOrganization(
          res.locals.actor,
          organizationSchema.parse(req.body),
        ),
      }),
  );
  router.get('/branches', authorize('branch:read'), async (req, res) =>
    res.json(
      await service.listBranches(res.locals.actor, listSchema.parse(req.query)),
    ),
  );
  router.post('/branches', authorize('branch:create'), async (req, res) =>
    res.status(201).json({
      data: await service.createBranch(
        res.locals.actor,
        branchSchema.parse(req.body),
      ),
    }),
  );
  router.get('/branches/:id', authorize('branch:read'), async (req, res) =>
    res.json({
      data: await service.getBranch(
        res.locals.actor,
        objectId.parse(req.params.id),
      ),
    }),
  );
  router.patch('/branches/:id', authorize('branch:write'), async (req, res) =>
    res.json({
      data: await service.updateBranch(
        res.locals.actor,
        objectId.parse(req.params.id),
        branchSchema.partial().parse(req.body),
      ),
    }),
  );
  router.get('/warehouses', authorize('warehouse:read'), async (req, res) =>
    res.json(
      await service.listWarehouses(
        res.locals.actor,
        listSchema.parse(req.query),
        req.query.branchId ? objectId.parse(req.query.branchId) : undefined,
      ),
    ),
  );
  router.post('/warehouses', authorize('warehouse:write'), async (req, res) =>
    res.status(201).json({
      data: await service.createWarehouse(
        res.locals.actor,
        warehouseSchema.parse(req.body),
      ),
    }),
  );
  router.patch(
    '/warehouses/:id',
    authorize('warehouse:write'),
    async (req, res) =>
      res.json({
        data: await service.updateWarehouse(
          res.locals.actor,
          objectId.parse(req.params.id),
          warehouseSchema.omit({ branchId: true }).partial().parse(req.body),
        ),
      }),
  );
  router.get('/employees', authorize('employee:read'), async (req, res) => {
    const input = listSchema.parse(req.query),
      actor = res.locals.actor;
    const filter = {
      role: { $nin: ['BUSINESS_CUSTOMER', 'INDIVIDUAL_CUSTOMER'] },
      ...(!globalRoles.includes(actor.role)
        ? { branchIds: { $in: actor.branchIds } }
        : {}),
      ...searchFilter(input.search),
    };
    const [data, total] = await Promise.all([
      User.find(filter)
        .select('name email role active branchIds createdAt')
        .sort(input.sort)
        .skip((input.page - 1) * input.limit)
        .limit(input.limit)
        .lean(),
      User.countDocuments(filter),
    ]);
    if (!globalRoles.includes(actor.role))
      for (const employee of data)
        employee.branchIds = employee.branchIds.filter((id) =>
          actor.branchIds.includes(String(id)),
        );
    res.json({ data, meta: { page: input.page, limit: input.limit, total } });
  });
  router.post('/employees', authorize('employee:write'), async (req, res) =>
    res.status(201).json({
      data: await service.createEmployee(
        res.locals.actor,
        employeeSchema.parse(req.body),
      ),
    }),
  );
  router.get('/roles', authorize('employee:read'), async (_req, res) =>
    res.json({ data: await Role.find().lean() }),
  );
  router.get('/permissions', authorize('employee:read'), async (_req, res) =>
    res.json({ data: await Permission.find().lean() }),
  );
  router.get('/audit-logs', authorize('audit:read'), async (req, res) => {
    const input = listSchema.parse(req.query);
    const [data, total] = await Promise.all([
      AuditLog.find()
        .sort({ createdAt: -1 })
        .skip((input.page - 1) * input.limit)
        .limit(input.limit)
        .lean(),
      AuditLog.countDocuments(),
    ]);
    res.json({ data, meta: { page: input.page, limit: input.limit, total } });
  });
  return router;
}
