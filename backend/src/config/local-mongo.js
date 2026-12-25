import { existsSync } from 'node:fs';
const installed = 'C:/Program Files/MongoDB/Server/8.3/bin/mongod.exe';
const systemBinary =
  process.env.MONGOMS_SYSTEM_BINARY ||
  (process.platform === 'win32' && existsSync(installed)
    ? installed
    : undefined);
export const localBinary = systemBinary
  ? { systemBinary }
  : { version: '8.0.15' };
