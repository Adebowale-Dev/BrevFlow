import mongoose from 'mongoose';
import { setServers } from 'node:dns';

export async function connectDatabase(uri) {
  const servers = process.env.MONGODB_DNS_SERVERS?.trim();
  if (servers && uri.startsWith('mongodb+srv://')) {
    setServers(servers.split(',').map((server) => server.trim()));
  }
  await mongoose.connect(uri, { serverSelectionTimeoutMS: 10000 });
  const hello = await mongoose.connection.db.admin().command({ hello: 1 });
  if (!hello.setName && hello.msg !== 'isdbgrid') {
    await mongoose.disconnect();
    throw new Error(
      'MongoDB must support transactions: use a replica set or Atlas',
    );
  }
}
