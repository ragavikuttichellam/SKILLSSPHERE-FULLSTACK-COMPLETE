const { MongoMemoryServer } = require('mongodb-memory-server');
const mongoose = require('mongoose');
const { assertEnv } = require('../../src/config/env');

let mongoServer;

beforeAll(async () => {
  process.env.NODE_ENV = 'test';
  process.env.JWT_ACCESS_SECRET = process.env.JWT_ACCESS_SECRET || 'test-access-secret-32-characters-minimum!';
  process.env.JWT_REFRESH_SECRET = process.env.JWT_REFRESH_SECRET || 'test-refresh-secret-32-characters-minimum!';
  mongoServer = await MongoMemoryServer.create();
  process.env.MONGO_URI = mongoServer.getUri();
  assertEnv();
  await mongoose.connect(process.env.MONGO_URI);
});

afterAll(async () => {
  await mongoose.disconnect();
  // Guard against mongoServer being undefined if create() failed above —
  // without this, a real setup failure gets masked by a confusing
  // "Cannot read properties of undefined (reading 'stop')" instead.
  if (mongoServer) await mongoServer.stop();
});

beforeEach(async () => {
  const collections = await mongoose.connection.db.collections();
  await Promise.all(collections.map((collection) => collection.deleteMany({})));
});
