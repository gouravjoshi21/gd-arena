/**
 * Centralized API response handler. Every controller sends responses through
 * this so the shape stays consistent across all endpoints:
 *
 *   Success: { success: true, message?, data? }
 *   Error:   { success: false, message, errors? }
 */
class ApiResponse {
  static success(res, { data = null, message = null, statusCode = 200 } = {}) {
    return res.status(statusCode).json({
      success: true,
      ...(message ? { message } : {}),
      ...(data !== null ? { data } : {}),
    });
  }

  static created(res, { data = null, message = null } = {}) {
    return ApiResponse.success(res, { data, message, statusCode: 201 });
  }

  static error(
    res,
    { message = "Something went wrong", statusCode = 500, errors = null } = {}
  ) {
    return res.status(statusCode).json({
      success: false,
      message,
      ...(errors ? { errors } : {}),
    });
  }
}

export { ApiResponse };
export default ApiResponse;
