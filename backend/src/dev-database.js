import { localBinary } from './config/local-mongo.js';
import { MongoMemoryReplSet } from 'mongodb-memory-server';
import { mkdirSync } from 'node:fs';
import { resolve } from 'node:path';
// Explicit development-only launcher. This is never imported by server.js.
if (process.env.NODE_ENV === 'production')
  throw new Error('Development database is disabled in production');
const dbPath = resolve(import.meta.dirname, '../../.local/mongodb');
mkdirSync(dbPath, { recursive: true });
const replica = await MongoMemoryReplSet.create({
  binary: localBinary,
  instanceOpts: [{ port: 27117, dbPath, storageEngine: 'wiredTiger' }],
  replSet: { count: 1, name: 'rs0', storageEngine: 'wiredTiger' },
});
console.info(
  'Development MongoDB replica set is running at mongodb://127.0.0.1:27117/bevflow?replicaSet=rs0',
);
console.info(
  'Data is persisted in .local/mongodb. Keep this terminal open; never expose it publicly.',
);
const stop = () => {
  void replica
    .stop({ doCleanup: false, force: false })
    .then(() => process.exit(0));
};
process.on('SIGINT', stop);
process.on('SIGTERM', stop);
