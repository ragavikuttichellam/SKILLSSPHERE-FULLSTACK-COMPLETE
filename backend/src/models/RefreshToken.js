const mongoose = require('mongoose');
const crypto = require('crypto');

const { Schema } = mongoose;

/**
 * Storing refresh tokens (hashed) lets us:
 *  - revoke a single device's session (logout) without killing every session
 *  - revoke ALL sessions on password change / suspected compromise
 *  - implement rotation: each refresh issues a new token and invalidates the old one,
 *    so a stolen-and-reused token is detectable.
 */
const refreshTokenSchema = new Schema(
  {
    user: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    tokenHash: { type: String, required: true, unique: true },
    userAgent: { type: String, default: '' },
    ip: { type: String, default: '' },
    expiresAt: { type: Date, required: true, index: { expires: 0 } }, // TTL index — Mongo auto-deletes
    revokedAt: { type: Date, default: null },
    replacedByTokenHash: { type: String, default: null },
  },
  { timestamps: true }
);

refreshTokenSchema.statics.hash = function (rawToken) {
  return crypto.createHash('sha256').update(rawToken).digest('hex');
};

const RefreshToken = mongoose.model('RefreshToken', refreshTokenSchema);

module.exports = RefreshToken;
