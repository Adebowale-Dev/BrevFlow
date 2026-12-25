import { localBinary } from '../src/config/local-mongo.js';
import { MongoMemoryReplSet } from 'mongodb-memory-server';
import mongoose from 'mongoose';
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
// Isolated browser-test fixtures. Never loads .env or connects to a real database.
const database = await MongoMemoryReplSet.create({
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
await User.create({
  name: 'Test Administrator',
  email: 'admin@example.test',
  passwordHash: await bcrypt.hash('Browser-test-password-123!', 12),
  role: 'SUPER_ADMIN',
});
const config = parseEnv({
  NODE_ENV: 'test',
  PORT: '4010',
  MONGODB_URI: database.getUri(),
  JWT_ACCESS_SECRET: 'browser-test-access-'.repeat(3),
  JWT_REFRESH_SECRET: 'browser-test-refresh-'.repeat(3),
  ALLOWED_ORIGINS: 'http://localhost:3100,http://localhost:3101',
});
const server = createApp(config).listen(4010, '127.0.0.1', () =>
  console.info('Isolated browser-test API ready on 4010'),
);
const stop = () =>
  server.close(() => {
    void mongoose
      .disconnect()
      .then(() => database.stop())
      .then(() => process.exit(0));
  });
process.on('SIGINT', stop);
process.on('SIGTERM', stop);
