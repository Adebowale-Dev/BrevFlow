import mongoose from 'mongoose';
import bcrypt from 'bcrypt';
import {
  Branch,
  Warehouse,
  Organization,
  AuditLog,
} from './organization.model.js';
import { User } from '../identity/identity.model.js';
import { canAccessBranch } from '../identity/permissions.js';
import { AppError } from '../../utils/errors.js';
import { branchFilter, searchFilter } from './organization.repository.js';
function scoped(actor, id) {
  if (!canAccessBranch(actor, id))
    throw new AppError(
      403,
      'BRANCH_FORBIDDEN',
      'This branch is outside your assigned scope',
    );
}
export class OrganizationService {
  async listBranches(actor, input) {
    const filter = {
      ...branchFilter(actor, '_id'),
      ...searchFilter(input.search),
      ...(input.active === undefined
        ? {}
        : { active: input.active === 'true' }),
    };
    const [data, total] = await Promise.all([
      Branch.find(filter)
        .sort(input.sort)
        .skip((input.page - 1) * input.limit)
        .limit(input.limit)
        .lean(),
      Branch.countDocuments(filter),
    ]);
    return { data, meta: { page: input.page, limit: input.limit, total } };
  }
  async getBranch(actor, id) {
    scoped(actor, id);
    const branch = await Branch.findById(id);
    if (!branch) throw new AppError(404, 'NOT_FOUND', 'Branch not found');
    return branch;
  }
  async createBranch(actor, input) {
    return mongoose.connection.transaction(async (session) => {
      const [branch] = await Branch.create([input], { session });
      await AuditLog.create(
        [
          {
            actorId: actor.id,
            action: 'branch.created',
            resourceId: String(branch._id),
            changes: input,
          },
        ],
        { session },
      );
      return branch;
    });
  }
  async updateBranch(actor, id, input) {
    scoped(actor, id);
    return mongoose.connection.transaction(async (session) => {
      const branch = await Branch.findByIdAndUpdate(
        id,
        { $set: input },
        { new: true, runValidators: true, session },
      );
      if (!branch) throw new AppError(404, 'NOT_FOUND', 'Branch not found');
      await AuditLog.create(
        [
          {
            actorId: actor.id,
            action: 'branch.updated',
            resourceId: id,
            changes: input,
          },
        ],
        { session },
      );
      return branch;
    });
  }
  async saveOrganization(actor, input) {
    return mongoose.connection.transaction(async (session) => {
      const org = await Organization.findOneAndUpdate(
        { key: 'primary' },
        { $set: input },
        { new: true, upsert: true, runValidators: true, session },
      );
      await AuditLog.create(
        [
          {
            actorId: actor.id,
            action: 'organization.updated',
            resourceId: String(org._id),
            changes: input,
          },
        ],
        { session },
      );
      return org;
    });
  }
  async listWarehouses(actor, input, branchId) {
    if (branchId) scoped(actor, branchId);
    const filter = {
      ...branchFilter(actor),
      ...(branchId ? { branchId } : {}),
      ...searchFilter(input.search),
      ...(input.active === undefined
        ? {}
        : { active: input.active === 'true' }),
    };
    const [data, total] = await Promise.all([
      Warehouse.find(filter)
        .sort(input.sort)
        .skip((input.page - 1) * input.limit)
        .limit(input.limit)
        .lean(),
      Warehouse.countDocuments(filter),
    ]);
    return { data, meta: { page: input.page, limit: input.limit, total } };
  }
  async createWarehouse(actor, input) {
    scoped(actor, input.branchId);
    return mongoose.connection.transaction(async (session) => {
      if (
        !(await Branch.exists({ _id: input.branchId, active: true }).session(
          session,
        ))
      )
        throw new AppError(404, 'NOT_FOUND', 'Active branch not found');
      const [warehouse] = await Warehouse.create([input], { session });
      await AuditLog.create(
        [
          {
            actorId: actor.id,
            action: 'warehouse.created',
            resourceId: String(warehouse._id),
            changes: input,
          },
        ],
        { session },
      );
      return warehouse;
    });
  }
  async updateWarehouse(actor, id, input) {
    return mongoose.connection.transaction(async (session) => {
      const warehouse = await Warehouse.findById(id).session(session);
      if (!warehouse)
        throw new AppError(404, 'NOT_FOUND', 'Warehouse not found');
      scoped(actor, String(warehouse.branchId));
      warehouse.set(input);
      await warehouse.save({ session });
      await AuditLog.create(
        [
          {
            actorId: actor.id,
            action: 'warehouse.updated',
            resourceId: id,
            changes: input,
          },
        ],
        { session },
      );
      return warehouse;
    });
  }
  async createEmployee(actor, input) {
    const unique = [...new Set(input.branchIds)];
    if (
      !unique.length &&
      !['EXECUTIVE', 'INVENTORY_DIRECTOR'].includes(input.role)
    )
      throw new AppError(400, 'BRANCH_REQUIRED', 'Assign at least one branch');
    const passwordHash = await bcrypt.hash(input.password, 12);
    return mongoose.connection.transaction(async (session) => {
      if (
        (await Branch.countDocuments({
          _id: { $in: unique },
          active: true,
        }).session(session)) !== unique.length
      )
        throw new AppError(400, 'INVALID_BRANCH', 'Select active branches');
      const [user] = await User.create(
        [
          {
            name: input.name,
            email: input.email,
            role: input.role,
            branchIds: unique,
            passwordHash,
          },
        ],
        { session },
      );
      await AuditLog.create(
        [
          {
            actorId: actor.id,
            action: 'employee.created',
            resourceId: String(user._id),
            changes: { role: input.role, branchIds: unique },
          },
        ],
        { session },
      );
      return {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        branchIds: user.branchIds,
      };
    });
  }
}
