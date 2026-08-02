/**
 * Standard error shape thrown from controllers/services.
 * The error middleware knows how to serialize this consistently.
 *
 * Usage: throw new ApiError(404, 'Course not found');
 *        throw new ApiError(400, 'Validation failed', [{ field: 'email', message: '...' }]);
 */
class ApiError extends Error {
  constructor(statusCode, message = 'Something went wrong', errors = [], stack = '') {
    super(message);
    this.statusCode = statusCode;
    this.success = false;
    this.errors = errors;
    this.data = null;

    if (stack) {
      this.stack = stack;
    } else {
      Error.captureStackTrace(this, this.constructor);
    }
  }
}

module.exports = ApiError;
