const mongoose = require('mongoose');
const { env } = require('./env');
const logger = require('../utils/logger');

let isConnected = false;

async function connectDB() {
  if (isConnected) return mongoose.connection;

  mongoose.set('strictQuery', true);

  try {
    await mongoose.connect(env.mongoUri, {
      autoIndex: !env.isProd, // build indexes lazily in prod via migration scripts instead
    });
    isConnected = true;
    logger.info(`✅ MongoDB connected → ${mongoose.connection.host}/${mongoose.connection.name}`);
  } catch (err) {
    logger.error(`❌ MongoDB connection failed: ${err.message}`);
    process.exit(1);
  }

  mongoose.connection.on('disconnected', () => {
    isConnected = false;
    logger.warn('⚠️  MongoDB disconnected');
  });

  mongoose.connection.on('error', (err) => {
    logger.error(`MongoDB error: ${err.message}`);
  });

  return mongoose.connection;
}

async function disconnectDB() {
  await mongoose.connection.close();
  isConnected = false;
}

module.exports = { connectDB, disconnectDB };
