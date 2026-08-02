const crypto = require('crypto');
const jwt = require('jsonwebtoken');
const { env } = require('../config/env');

/**
 * Access tokens are short-lived (15m default) and carry the user's
 * identity + role so middleware can authorize requests without a DB hit.
 */
function signAccessToken(user) {
  return jwt.sign(
    {
      sub: user._id.toString(),
      role: user.role,
      email: user.email,
    },
    env.jwt.accessSecret,
    { expiresIn: env.jwt.accessExpiry }
  );
}

/**
 * Refresh tokens are long-lived (30d default) and carry only the user id.
 * They are stored hashed in the RefreshToken collection so any single
 * token can be revoked (logout, password change, suspected theft) without
 * invalidating every session — this is the "rotation" pattern.
 */
function signRefreshToken(user) {
  return jwt.sign({ sub: user._id.toString() }, env.jwt.refreshSecret, {
    expiresIn: env.jwt.refreshExpiry,
    jwtid: crypto.randomBytes(16).toString('hex'),
  });
}

function verifyAccessToken(token) {
  return jwt.verify(token, env.jwt.accessSecret);
}

function verifyRefreshToken(token) {
  return jwt.verify(token, env.jwt.refreshSecret);
}

/** Converts "15m" / "30d" style strings to a millisecond duration for cookie maxAge. */
function expiryToMs(expiry) {
  const match = /^(\d+)([smhd])$/.exec(expiry);
  if (!match) return 15 * 60 * 1000;
  const value = parseInt(match[1], 10);
  const unit = match[2];
  const unitMs = { s: 1000, m: 60000, h: 3600000, d: 86400000 };
  return value * unitMs[unit];
}

module.exports = {
  signAccessToken,
  signRefreshToken,
  verifyAccessToken,
  verifyRefreshToken,
  expiryToMs,
};
