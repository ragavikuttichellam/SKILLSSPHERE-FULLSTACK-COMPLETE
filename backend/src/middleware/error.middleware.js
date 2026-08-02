const ApiError = require('../utils/ApiError');
const logger = require('../utils/logger');
const { env } = require('../config/env');
const multer = require('multer');

/**
 * Catches every error forwarded via next(err) — including ones thrown
 * inside asyncHandler-wrapped controllers — and serializes it into the
 * consistent ApiError shape the frontend expects. Also translates raw
 * Mongoose/JWT errors into clean ApiErrors so internals never leak.
 */
// eslint-disable-next-line no-unused-vars
function errorMiddleware(err, req, res, next) {
  let error = err;

  if (!(error instanceof ApiError)) {
    let statusCode = error.statusCode || 500;
    let message = error.message || 'Internal server error';

    // Mongoose duplicate key (unique index violation) — applies to more than
    // just User.email (Course.slug, Enrollment student+course,
    // Certificate student+course, Lesson courseId+order, etc.), so the
    // message must stay generic rather than assuming "account".
    if (error.code === 11000) {
      const fields = Object.keys(error.keyValue || {});
      statusCode = 409;
      message = fields.length
        ? `A record with this ${fields.join(', ')} already exists.`
        : 'A record with these values already exists.';
    }

    // Mongoose validation error
    if (error.name === 'ValidationError') {
      statusCode = 400;
      message = Object.values(error.errors).map((e) => e.message).join(', ');
    }

    // Mongoose invalid ObjectId
    if (error.name === 'CastError') {
      statusCode = 400;
      message = `Invalid ${error.path}: ${error.value}`;
    }

    // Multer upload errors (file too large, unexpected field name, etc.)
    if (error instanceof multer.MulterError) {
      statusCode = 400;
      message =
        error.code === 'LIMIT_FILE_SIZE'
          ? 'File is too large. Maximum size is 5MB.'
          : `Upload error: ${error.message}`;
    }

    error = new ApiError(statusCode, message, [], err.stack);
  }

  if (error.statusCode >= 500) {
    logger.error(`${req.method} ${req.originalUrl} → ${error.message}\n${error.stack}`);
  } else {
    logger.warn(`${req.method} ${req.originalUrl} → ${error.statusCode} ${error.message}`);
  }

  res.status(error.statusCode).json({
    success: false,
    statusCode: error.statusCode,
    message: error.message,
    errors: error.errors,
    // Stack traces only in development — never leak internals in prod.
    ...(env.isProd ? {} : { stack: error.stack }),
  });
}

module.exports = errorMiddleware;
