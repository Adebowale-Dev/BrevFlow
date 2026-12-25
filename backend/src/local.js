if (process.env.NODE_ENV !== 'development') throw Error('Development only');
process.env.MONGODB_URI = 'mongodb://127.0.0.1:27117/bevflow?replicaSet=rs0';
if (process.argv.includes('--seed')) await import('./seed.js');
else await import('./server.js');
