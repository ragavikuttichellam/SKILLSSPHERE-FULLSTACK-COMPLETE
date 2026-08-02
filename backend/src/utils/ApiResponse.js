/**
 * Standard success response shape. Every controller should respond with
 * `res.status(code).json(new ApiResponse(code, data, message))` so the
 * frontend can rely on a single consistent envelope: { success, statusCode, data, message }.
 */
class ApiResponse {
  constructor(statusCode, data = null, message = 'Success') {
    this.statusCode = statusCode;
    this.success = statusCode < 400;
    this.data = data;
    this.message = message;
  }
}

module.exports = ApiResponse;
