const http = require('http');
const { Server } = require('socket.io');

const { assertEnv, env } = require('./config/env');
const { connectDB, disconnectDB } = require('./config/db');
const logger = require('./utils/logger');
const { registerSocketHandlers } = require('./sockets');

assertEnv();

const app = require('./app');

const httpServer = http.createServer(app);

const io = new Server(httpServer, {
  cors: { origin: env.clientUrl, credentials: true },
});

registerSocketHandlers(io);

app.set('io', io);

async function start() {
  await connectDB();
  httpServer.listen(env.port, () => {
    logger.info(`🚀 SkillSphere API running on port ${env.port} [${env.nodeEnv}]`);
    logger.info(`   Health: http://localhost:${env.port}/api/v1/health`);
  });
}

async function shutdown(signal) {
  logger.info(`\n${signal} received. Shutting down gracefully...`);
  httpServer.close(async () => {
    await disconnectDB();
    logger.info('✅ Shutdown complete.');
    process.exit(0);
  });
  setTimeout(() => process.exit(1), 10000).unref();
}

process.on('SIGTERM', () => shutdown('SIGTERM'));
process.on('SIGINT',  () => shutdown('SIGINT'));

process.on('unhandledRejection', (reason) => {
  logger.error(`Unhandled Rejection: ${reason}`);
});

process.on('uncaughtException', (err) => {
  logger.error(`Uncaught Exception: ${err.message}\n${err.stack}`);
  process.exit(1);
});

start();