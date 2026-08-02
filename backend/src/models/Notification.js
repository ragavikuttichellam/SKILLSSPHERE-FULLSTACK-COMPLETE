const mongoose = require('mongoose');
const { Schema } = mongoose;

const notificationSchema = new Schema({
  user: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  type: { type: String, enum: ['course', 'job', 'payment', 'certificate', 'community', 'system'], required: true },
  title: { type: String, required: true, maxlength: 150 },
  message: { type: String, required: true, maxlength: 500 },
  link: { type: String, default: '' },
  isRead: { type: Boolean, default: false },
}, { timestamps: true });

// Matches notification.routes.js's two real query shapes exactly:
// - GET /mine:      find({ user }).sort({ createdAt: -1 }).limit(50)
// - PATCH /read-all: updateMany({ user, isRead: false }, ...)
// Both single-field indexes previously on `user` and `isRead` are superseded
// by these — `user` is the leading field of both compound indexes below, so
// it no longer needs its own separate index, and a standalone `isRead`
// index was never actually useful on its own since every query in this
// codebase that filters on isRead also filters on user first.
notificationSchema.index({ user: 1, createdAt: -1 });
notificationSchema.index({ user: 1, isRead: 1 });

const Notification = mongoose.model('Notification', notificationSchema);
module.exports = Notification;
