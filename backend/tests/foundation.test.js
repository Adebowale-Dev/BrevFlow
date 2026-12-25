import { stockTests } from './stock.js';
import { localBinary } from '../src/config/local-mongo.js';
import { beforeAll, afterAll, describe, it, expect } from 'vitest';
import request from 'supertest';
import mongoose from 'mongoose';
import { MongoMemoryReplSet } from 'mongodb-memory-server';
import bcrypt from 'bcrypt';
import { createApp } from '../src/app.js';
import { parseEnv } from '../src/config/env.js';
import {
  User,
  RefreshSession,
} from '../src/modules/identity/identity.model.js';
import {
  Branch,
  Warehouse,
  AuditLog,
  Organization,
} from '../src/modules/organization/organization.model.js';
import {
  roles,
  grants,
  canAccessBranch,
  hasPermission,
} from '../src/modules/identity/permissions.js';
import { IdentityService } from '../src/modules/identity/identity.service.js';
const config = parseEnv({
  NODE_ENV: 'test',
  MONGODB_URI: 'mongodb://localhost/test',
  JWT_ACCESS_SECRET: 'test-access-secret-'.repeat(3),
  JWT_REFRESH_SECRET: 'test-refresh-secret-'.repeat(3),
});
const app = createApp(config);
let database;
let adminToken;
let managerToken;
let first;
let second;
const branch = (code) => ({
  name: `Branch ${code}`,
  code,
  address: '12 Market Road, Lagos',
  operatingHours: 'Mon–Sat 08:00–18:00',
});
beforeAll(async () => {
  database = await MongoMemoryReplSet.create({
    replSet: { count: 1 },
    binary: localBinary,
  });
  await mongoose.connect(database.getUri());
  await Promise.all([
    User.init(),
    RefreshSession.init(),
    Branch.init(),
    Warehouse.init(),
    AuditLog.init(),
    Organization.init(),
  ]);
  const passwordHash = await bcrypt.hash('Test-password-123!', 12);
  const admin = await User.create({
    name: 'Admin',
    email: 'admin@example.test',
    passwordHash,
    role: 'SUPER_ADMIN',
  });
  adminToken = (
    await new IdentityService(config).issue({
      id: String(admin._id),
      name: admin.name,
      email: admin.email,
      role: 'SUPER_ADMIN',
      branchIds: [],
    })
  ).accessToken;
  const a = await request(app)
    .post('/api/v1/branches')
    .auth(adminToken, { type: 'bearer' })
    .send(branch('LA'));
  expect(a.status).toBe(201);
  first = a.body.data._id;
  const b = await request(app)
    .post('/api/v1/branches')
    .auth(adminToken, { type: 'bearer' })
    .send(branch('AB'));
  second = b.body.data._id;
  const manager = await User.create({
    name: 'Manager',
    email: 'manager@example.test',
    passwordHash,
    role: 'BRANCH_MANAGER',
    branchIds: [first],
  });
  managerToken = (
    await new IdentityService(config).issue({
      id: String(manager._id),
      name: manager.name,
      email: manager.email,
      role: 'BRANCH_MANAGER',
      branchIds: [first],
    })
  ).accessToken;
}, 120000);
afterAll(async () => {
  await mongoose.disconnect();
  await database?.stop();
});
describe('foundation authorization', () => {
  it('defines all fourteen roles with explicit grants', () => {
    expect(roles).toHaveLength(14);
    for (const role of roles) expect(grants[role]).toBeDefined();
  });
  it('requires authentication', async () => {
    expect((await request(app).get('/api/v1/branches')).status).toBe(401);
  });
  it('only lists assigned branches', async () => {
    const res = await request(app)
      .get('/api/v1/branches')
      .auth(managerToken, { type: 'bearer' });
    expect(res.body.meta.total).toBe(1);
    expect(res.body.data[0]._id).toBe(first);
  });
  it('rejects direct access and writes outside branch scope', async () => {
    expect(
      (
        await request(app)
          .get(`/api/v1/branches/${second}`)
          .auth(managerToken, { type: 'bearer' })
      ).status,
    ).toBe(403);
    expect(
      (
        await request(app)
          .patch(`/api/v1/branches/${second}`)
          .auth(managerToken, { type: 'bearer' })
          .send({ active: false })
      ).status,
    ).toBe(403);
    expect(
      (
        await request(app)
          .post('/api/v1/warehouses')
          .auth(managerToken, { type: 'bearer' })
          .send({
            branchId: second,
            name: 'Store',
            code: 'ST',
            address: '12 Warehouse Road',
          })
      ).status,
    ).toBe(403);
  });
  it('rejects branch creation by a manager', async () => {
    expect(
      (
        await request(app)
          .post('/api/v1/branches')
          .auth(managerToken, { type: 'bearer' })
          .send(branch('XX'))
      ).status,
    ).toBe(403);
  });
  it('records changes and audit entries atomically', async () => {
    const res = await request(app)
      .post('/api/v1/warehouses')
      .auth(managerToken, { type: 'bearer' })
      .send({
        branchId: first,
        name: 'Main store',
        code: 'MAIN',
        address: '12 Warehouse Road',
      });
    expect(res.status).toBe(201);
    expect(
      await AuditLog.countDocuments({
        resourceId: res.body.data._id,
        action: 'warehouse.created',
      }),
    ).toBe(1);
  });
  it('rejects duplicate codes and malformed identifiers', async () => {
    expect(
      (
        await request(app)
          .post('/api/v1/branches')
          .auth(adminToken, { type: 'bearer' })
          .send(branch('LA'))
      ).status,
    ).toBe(409);
    expect(
      (
        await request(app)
          .get('/api/v1/branches/not-an-id')
          .auth(adminToken, { type: 'bearer' })
      ).status,
    ).toBe(400);
  });
  it('preserves omitted settings during partial updates', async () => {
    await request(app)
      .patch(`/api/v1/branches/${first}`)
      .auth(adminToken, { type: 'bearer' })
      .send({ deliveryEnabled: true });
    const res = await request(app)
      .patch(`/api/v1/branches/${first}`)
      .auth(adminToken, { type: 'bearer' })
      .send({ name: 'Lagos Central' });
    expect(res.status).toBe(200);
    expect(res.body.data.deliveryEnabled).toBe(true);
  });
  it('creates employees only with validated active branch assignments', async () => {
    const employee = {
      name: 'Warehouse officer',
      email: 'warehouse@example.test',
      password: 'Test-password-123!',
      role: 'WAREHOUSE_OFFICER',
      branchIds: [first],
    };
    expect(
      (
        await request(app)
          .post('/api/v1/employees')
          .auth(managerToken, { type: 'bearer' })
          .send(employee)
      ).status,
    ).toBe(403);
    const res = await request(app)
      .post('/api/v1/employees')
      .auth(adminToken, { type: 'bearer' })
      .send(employee);
    expect(res.status).toBe(201);
    expect(res.body.data.passwordHash).toBeUndefined();
  });
  it('denies customer administration permissions', () => {
    const actor = {
      id: 'customer',
      name: 'Customer',
      email: 'customer@test',
      role: 'BUSINESS_CUSTOMER',
      branchIds: [],
    };
    expect(hasPermission(actor, 'branch:read')).toBe(false);
    expect(canAccessBranch(actor, first)).toBe(false);
  });
  it('treats search metacharacters as literal text', async () => {
    const res = await request(app)
      .get('/api/v1/branches?search=.*')
      .auth(adminToken, { type: 'bearer' });
    expect(res.status).toBe(200);
    expect(res.body.meta.total).toBe(0);
  });
});
describe('authentication', () => {
  it('does not accept privilege escalation at registration', async () => {
    const res = await request(app).post('/api/v1/auth/register').send({
      name: 'Intruder',
      email: 'intruder@example.test',
      password: 'Test-password-123!',
      role: 'SUPER_ADMIN',
    });
    expect(res.status).toBe(400);
  });
  it('keeps business verification and credit unapproved', async () => {
    const res = await request(app)
      .post('/api/v1/auth/register')
      .set('x-client-type', 'mobile')
      .send({
        name: 'Business',
        email: 'business@example.test',
        password: 'Test-password-123!',
        role: 'BUSINESS_CUSTOMER',
      });
    expect(res.status).toBe(201);
    expect(res.body.data.accessToken).toBeTypeOf('string');
    const user = await User.findOne({ email: 'business@example.test' });
    expect(user?.businessVerified).toBe(false);
    expect(user?.creditApproved).toBe(false);
  });
  it('uses HttpOnly cookies without browser token response', async () => {
    const res = await request(app)
      .post('/api/v1/auth/login')
      .send({ email: 'admin@example.test', password: 'Test-password-123!' });
    expect(res.status).toBe(200);
    expect(res.body.data.accessToken).toBeUndefined();
    expect(String(res.headers['set-cookie'])).toContain('HttpOnly');
  });
  it('rotates refresh tokens and revokes the family on reuse', async () => {
    const login = await request(app)
      .post('/api/v1/auth/login')
      .set('x-client-type', 'mobile')
      .send({ email: 'admin@example.test', password: 'Test-password-123!' });
    const old = login.body.data.refreshToken;
    const refresh = await request(app)
      .post('/api/v1/auth/refresh')
      .set('x-client-type', 'mobile')
      .send({ refreshToken: old });
    expect(refresh.status).toBe(200);
    expect(
      (
        await request(app)
          .post('/api/v1/auth/refresh')
          .send({ refreshToken: old })
      ).status,
    ).toBe(401);
    expect(
      (
        await request(app)
          .post('/api/v1/auth/refresh')
          .send({ refreshToken: refresh.body.data.refreshToken })
      ).status,
    ).toBe(401);
  });
  it('revokes refresh tokens on logout', async () => {
    const login = await request(app)
      .post('/api/v1/auth/login')
      .set('x-client-type', 'mobile')
      .send({ email: 'admin@example.test', password: 'Test-password-123!' });
    const refreshToken = login.body.data.refreshToken;
    await request(app).post('/api/v1/auth/logout').send({ refreshToken });
    expect(
      (await request(app).post('/api/v1/auth/refresh').send({ refreshToken }))
        .status,
    ).toBe(401);
  });
  it('allows only one concurrent refresh and invalidates replayed families', async () => {
    const login = await request(app)
      .post('/api/v1/auth/login')
      .set('x-client-type', 'mobile')
      .send({ email: 'admin@example.test', password: 'Test-password-123!' });
    const refreshToken = login.body.data.refreshToken;
    const responses = await Promise.all(
      [1, 2].map(() =>
        request(app)
          .post('/api/v1/auth/refresh')
          .set('x-client-type', 'mobile')
          .send({ refreshToken }),
      ),
    );
    expect(responses.map((r) => r.status).sort()).toEqual([200, 401]);
    const success = responses.find((r) => r.status === 200);
    expect(
      (
        await request(app)
          .post('/api/v1/auth/refresh')
          .send({ refreshToken: success.body.data.refreshToken })
      ).status,
    ).toBe(401);
  });
  it('rejects operators supplied instead of credentials', async () => {
    expect(
      (
        await request(app)
          .post('/api/v1/auth/login')
          .send({ email: { $ne: null }, password: 'anything' })
      ).status,
    ).toBe(400);
  });
  it('blocks foreign origins', async () => {
    expect(
      (
        await request(app)
          .post('/api/v1/auth/login')
          .set('origin', 'https://untrusted.example')
          .send({})
      ).status,
    ).toBe(403);
  });
  it('reloads account status for existing access tokens', async () => {
    const user = await User.create({
      name: 'Disabled user',
      email: 'disabled@example.test',
      passwordHash: await bcrypt.hash('Test-password-123!', 12),
      role: 'SALES_OFFICER',
      branchIds: [first],
    });
    const tokens = await new IdentityService(config).issue({
      id: String(user._id),
      name: user.name,
      email: user.email,
      role: 'SALES_OFFICER',
      branchIds: [first],
    });
    await User.updateOne({ _id: user._id }, { $set: { active: false } });
    expect(
      (
        await request(app)
          .get('/api/v1/branches')
          .auth(tokens.accessToken, { type: 'bearer' })
      ).status,
    ).toBe(401);
  });
  it('rejects placeholder secrets', () => {
    expect(() =>
      parseEnv({
        ...config,
        PORT: String(config.PORT),
        JWT_ACCESS_SECRET: 'replace-with-placeholder-secret-12345',
      }),
    ).toThrow();
  });
});

stockTests(() => ({ app, first, second, adminToken, managerToken }));
