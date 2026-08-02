const { verifyAccessToken } = require('../utils/tokens');
const { User } = require('../models/User');
const Notification = require('../models/Notification');
const logger = require('../utils/logger');

// Map userId → Set of socket ids (a user can have multiple browser tabs open)
const userSockets = new Map();

function registerSocketHandlers(io) {
  // Auth middleware for socket connections
  io.use(async (socket, next) => {
    try {
      const token = socket.handshake.auth?.token || socket.handshake.query?.token;
      if (!token) return next(new Error('Authentication required'));
      const decoded = verifyAccessToken(token);
      const user = await User.findById(decoded.sub).select('_id firstName role');
      if (!user || !user.isActive) return next(new Error('Account not found'));
      socket.user = user;
      next();
    } catch {
      next(new Error('Invalid token'));
    }
  });

  io.on('connection', (socket) => {
    const userId = socket.user._id.toString();
    logger.info(`🔌 Socket connected: ${socket.user.firstName} (${socket.id})`);

    // Track all sockets for this user
    if (!userSockets.has(userId)) userSockets.set(userId, new Set());
    userSockets.get(userId).add(socket.id);

    // Join a personal room for direct notifications
    socket.join(`user:${userId}`);

    // Handle disconnect
    socket.on('disconnect', () => {
      const sockets = userSockets.get(userId);
      if (sockets) {
        sockets.delete(socket.id);
        if (sockets.size === 0) userSockets.delete(userId);
      }
      logger.info(`🔌 Disconnected: ${socket.user.firstName} (${socket.id})`);
    });

    // Mark notifications as read
    socket.on('notifications:markRead', async (notifIds) => {
      if (!Array.isArray(notifIds)) return;
      await Notification.updateMany(
        { _id: { $in: notifIds }, user: userId },
        { isRead: true }
      );
      socket.emit('notifications:updated');
    });
  });
}

/**
 * Emit a real-time notification to a specific user.
 * Called from controllers after significant events (enrollment, payment, etc.)
 */
async function emitNotification(io, userId, { type, title, message, link = '' }) {
  try {
    const notif = await Notification.create({
      user: userId, type, title, message, link,
    });
    io.to(`user:${userId.toString()}`).emit('notification:new', notif);
    return notif;
  } catch (err) {
    logger.error(`Failed to emit notification to user ${userId}: ${err.message}`);
  }
}

module.exports = { registerSocketHandlers, emitNotification };
