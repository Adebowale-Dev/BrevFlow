import 'dotenv/config';
import bcrypt from 'bcrypt';
import mongoose from 'mongoose';
import { z } from 'zod';
import { parseEnv } from './config/env.js';
import { connectDatabase } from './config/database.js';
import { Role, Permission, User } from './modules/identity/identity.model.js';
import { roles, permissions, grants } from './modules/identity/permissions.js';
import { password } from './modules/identity/identity.validation.js';
async function seed() {
  const config = parseEnv(process.env);
  if (config.NODE_ENV === 'production')
    throw new Error('Development seed is disabled in production');
  const credentials = z
    .object({ SEED_ADMIN_EMAIL: z.email(), SEED_ADMIN_PASSWORD: password })
    .parse(process.env);
  await connectDatabase(config.MONGODB_URI);
  for (const name of permissions)
    await Permission.updateOne(
      { name },
      { $setOnInsert: { name } },
      { upsert: true },
    );
  for (const name of roles)
    await Role.updateOne(
      { name },
      { $set: { permissions: grants[name] } },
      { upsert: true },
    );
  const existing = await User.findOne({
    email: credentials.SEED_ADMIN_EMAIL.toLowerCase(),
  });
  if (existing && existing.role !== 'SUPER_ADMIN')
    throw new Error(
      'Seed email belongs to a different role; refusing privilege escalation',
    );
  if (!existing)
    await User.create({
      name: 'BevFlow Administrator',
      email: credentials.SEED_ADMIN_EMAIL.toLowerCase(),
      passwordHash: await bcrypt.hash(credentials.SEED_ADMIN_PASSWORD, 12),
      role: 'SUPER_ADMIN',
    });
  console.info(
    'Roles and permissions seeded. Admin exists; existing passwords are unchanged.',
  );
}
seed()
  .catch((e) => {
    console.error(
      e instanceof z.ZodError ? 'Invalid seed configuration' : e.message,
    );
    process.exitCode = 1;
  })
  .finally(() => mongoose.disconnect());
