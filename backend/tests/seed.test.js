import { it, expect } from 'vitest';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { randomBytes } from 'node:crypto';
import mongoose from 'mongoose';
import { MongoMemoryReplSet } from 'mongodb-memory-server';
import { localBinary } from '../src/config/local-mongo.js';
import {
  User,
  Role,
  Permission,
} from '../src/modules/identity/identity.model.js';
import { permissions } from '../src/modules/identity/permissions.js';
it('seeds a complete policy catalogue without replacing admin credentials', async () => {
  const db = await MongoMemoryReplSet.create({
    binary: localBinary,
    replSet: { count: 1 },
  });
  try {
    const secret = () => randomBytes(36).toString('hex');
    const env = {
      ...process.env,
      NODE_ENV: 'test',
      MONGODB_URI: db.getUri(),
      JWT_ACCESS_SECRET: secret(),
      JWT_REFRESH_SECRET: secret(),
      SEED_ADMIN_EMAIL: 'seed@example.test',
    };
    const seed = () =>
      promisify(execFile)(process.execPath, ['src/seed.js'], {
        env: { ...env, SEED_ADMIN_PASSWORD: secret() },
      });
    await mongoose.connect(env.MONGODB_URI);
    await seed();
    const first = await User.findOne().select('+passwordHash').orFail();
    expect(first.role).toBe('SUPER_ADMIN');
    await seed();
    expect(await User.countDocuments()).toBe(1);
    expect(
      (await User.findOne().select('+passwordHash').orFail()).passwordHash,
    ).toBe(first.passwordHash);
    expect(await Role.countDocuments()).toBe(14);
    expect(await Permission.countDocuments()).toBe(permissions.length);
  } finally {
    await mongoose.disconnect();
    await db.stop();
  }
}, 120000);
