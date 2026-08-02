const rateLimit = require('express-rate-limit');
const { env } = require('../config/env');

/** General API limiter — applied globally in app.js. */
const apiLimiter = rateLimit({
  windowMs: env.rateLimit.windowMs,
  max: env.rateLimit.max,
  standardHeaders: true,
  legacyHeaders: false,
  message: { success: false, statusCode: 429, message: 'Too many requests. Please try again later.' },
});

/**
 * Tighter limiter specifically for login/register/forgot-password —
 * these are the endpoints brute-force and credential-stuffing attacks target.
 */
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 10,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    statusCode: 429,
    message: 'Too many attempts. Please wait 15 minutes before trying again.',
  },
});

module.exports = { apiLimiter, authLimiter };
