import {
  registerUser,
  loginUser,
  refreshAccessToken,
  logoutUser,
  forgotPassword,
  resetPassword,
} from "../services/auth.service.js";
import { ApiError } from "../utils/api-error.js";
import { asyncHandler } from "../utils/async-handler.js";
import { ApiResponse } from "../utils/api-response.js";
import {
  REFRESH_COOKIE_NAME,
  refreshCookieOptions,
  clearRefreshCookieOptions,
} from "../lib/cookie.js";
import {
  registerSchema,
  loginSchema,
  forgotPasswordSchema,
  resetPasswordSchema,
  refreshSchema,
} from "../schemas/auth.schema.js";

function validate(schema, body) {
  const result = schema.safeParse(body);
  if (!result.success) {
    throw ApiError.badRequest("Invalid request data", result.error.flatten().fieldErrors);
  }
  return result.data;
}

// POST /api/auth/register
export const register = asyncHandler(async (req, res) => {
  const input = validate(registerSchema, req.body);
  const result = await registerUser(input);
  res.cookie(REFRESH_COOKIE_NAME, result.refreshToken, refreshCookieOptions());
  return ApiResponse.created(res, {
    data: { user: result.user, accessToken: result.accessToken },
    message: "Account created successfully.",
  });
});

// POST /api/auth/login
export const login = asyncHandler(async (req, res) => {
  const input = validate(loginSchema, req.body);
  const result = await loginUser(input);
  res.cookie(REFRESH_COOKIE_NAME, result.refreshToken, refreshCookieOptions());
  return ApiResponse.success(res, {
    data: { user: result.user, accessToken: result.accessToken },
  });
});

// POST /api/auth/refresh
export const refresh = asyncHandler(async (req, res) => {
  const parsed = refreshSchema.safeParse(req.body);
  const bodyRefreshToken = parsed.success ? parsed.data.refreshToken : undefined;
  const refreshToken = req.cookies?.[REFRESH_COOKIE_NAME] ?? bodyRefreshToken;

  if (!refreshToken) {
    throw ApiError.unauthorized("Missing refresh token.");
  }

  const result = await refreshAccessToken(refreshToken);
  res.cookie(REFRESH_COOKIE_NAME, result.refreshToken, refreshCookieOptions());
  return ApiResponse.success(res, {
    data: { user: result.user, accessToken: result.accessToken },
  });
});

// POST /api/auth/logout
export const logout = asyncHandler(async (req, res) => {
  const refreshToken =
    req.cookies?.[REFRESH_COOKIE_NAME] ?? req.body?.refreshToken;

  if (refreshToken) {
    await logoutUser(refreshToken);
  }

  res.clearCookie(REFRESH_COOKIE_NAME, clearRefreshCookieOptions());
  return ApiResponse.success(res, { message: "Logged out." });
});

// POST /api/auth/forgot-password
export const forgotPasswordHandler = asyncHandler(async (req, res) => {
  const input = validate(forgotPasswordSchema, req.body);
  await forgotPassword(input);
  // Always the same response to avoid email enumeration.
  return ApiResponse.success(res, {
    message: "If an account exists for that email, a reset link has been sent.",
  });
});

// POST /api/auth/reset-password
export const resetPasswordHandler = asyncHandler(async (req, res) => {
  const input = validate(resetPasswordSchema, req.body);
  await resetPassword(input);
  return ApiResponse.success(res, { message: "Password reset successfully." });
});

// GET /api/auth/me (protected)
export const me = asyncHandler(async (req, res) => {
  return ApiResponse.success(res, { data: { user: req.user } });
});

// GET /api/auth/profile (protected)
export const profileHandler = asyncHandler(async (req, res) => {
  const { getUserDetails } = await import("../services/admin.service.js");
  const user = await getUserDetails(req.user.id);
  return ApiResponse.success(res, { data: { user } });
});

// GET /api/auth/profile/:id (protected)
export const userProfileHandler = asyncHandler(async (req, res) => {
  const targetId = parseInt(req.params.id, 10);
  if (isNaN(targetId)) {
    throw ApiError.badRequest("Invalid user ID.");
  }
  const { getUserDetails } = await import("../services/admin.service.js");
  const user = await getUserDetails(targetId);
  return ApiResponse.success(res, { data: { user } });
});
