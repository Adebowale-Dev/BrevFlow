import { sweep } from './modules/stock/service.js';
import 'dotenv/config';
import mongoose from 'mongoose';
import { parseEnv } from './config/env.js';
import { connectDatabase } from './config/database.js';
import { createApp } from './app.js';
import { logger } from './config/logger.js';
import { once } from 'node:events';
import { connecting, failed, listening } from './config/terminal.js';
async function main() {
  const config = parseEnv(process.env);
  connecting();
  await connectDatabase(config.MONGODB_URI);
  const server = createApp(config).listen(config.PORT);
  await once(server, 'listening');
  listening(config);
  let sweeping = false;
  const expire = async () => {
    if (sweeping) return;
    sweeping = true;
    try {
      await sweep();
    } catch {
      logger.error('Inventory expiry sweep failed');
    } finally {
      sweeping = false;
    }
  };
  setInterval(expire, 30000).unref();
  void expire();
  const shutdown = () => {
    server.close(() => {
      void mongoose.disconnect().then(() => process.exit(0));
    });
    setTimeout(() => process.exit(1), 10000).unref();
  };
  process.on('SIGINT', shutdown);
  process.on('SIGTERM', shutdown);
}
main().catch((error) => {
  failed(error);
  process.exit(1);
});
