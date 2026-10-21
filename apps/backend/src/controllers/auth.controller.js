import {
  registerUser,
  loginUser,
  refreshAccessToken,
  logoutUser,
  forgotPassword,
  resetPassword,
  getGoogleAuthUrl,
  handleGoogleCallback,
  authenticateWithGoogleToken,
} from "../services/auth.service.js";
import { env } from "../config/env.js";
import { prisma } from "../lib/prisma.js";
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
  const user = await prisma.user.findUnique({
    where: { id: req.user.id },
    select: {
      id: true,
      name: true,
      email: true,
      role: true,
      avatarUrl: true,
      avatarFileId: true,
      googleId: true,
      createdAt: true,
      updatedAt: true,
    },
  });
  if (!user) {
    throw ApiError.unauthorized("User not found.");
  }
  return ApiResponse.success(res, { data: { user } });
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

// GET /api/auth/google
// Initiates the Google OAuth authorization redirect
export const googleAuth = asyncHandler(async (req, res) => {
  const redirect = req.query.redirect;
  let origin = req.query.origin;

  if (!origin && req.headers.referer) {
    try {
      origin = new URL(req.headers.referer).origin;
    } catch (_) {}
  }

  if (!env.GOOGLE_CLIENT_ID) {
    const targetOrigin = origin || env.APP_URL || "http://localhost:5173";
    const msg = encodeURIComponent(
      "Google OAuth is not configured yet. Please set GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET in apps/backend/.env"
    );
    return res.redirect(`${targetOrigin}/login?error=${msg}`);
  }

  const authUrl = getGoogleAuthUrl({ redirect, origin });
  return res.redirect(authUrl);
});

// GET /api/auth/google/callback
// Handles callback redirect from Google, issues cookies & tokens, and redirects back to frontend
export const googleCallback = asyncHandler(async (req, res) => {
  const { code, state, error, error_description } = req.query;

  // Extract origin from state if present for graceful error redirects
  let origin = env.APP_URL;
  try {
    if (state) {
      const parsed = JSON.parse(Buffer.from(state, "base64url").toString("utf8"));
      if (parsed.origin) origin = parsed.origin;
    }
  } catch (_) {}

  if (error) {
    const message = encodeURIComponent(error_description || error || "Google sign-in was cancelled.");
    return res.redirect(`${origin}/login?error=${message}`);
  }

  try {
    const result = await handleGoogleCallback({ code, state });

    // Set refresh token cookie on backend domain
    res.cookie(REFRESH_COOKIE_NAME, result.refreshToken, refreshCookieOptions());

    // Redirect user to frontend callback page with tokens in query params
    const targetRedirect = encodeURIComponent(result.redirect || "/profile");
    const callbackUrl = `${result.origin}/auth/callback?token=${result.accessToken}&refreshToken=${result.refreshToken}&redirect=${targetRedirect}`;
    return res.redirect(callbackUrl);
  } catch (err) {
    console.error("Google OAuth callback error:", err);
    const message = encodeURIComponent(err.message || "Failed to complete Google authentication.");
    return res.redirect(`${origin}/login?error=${message}`);
  }
});

// POST /api/auth/google
// Direct Google credential / ID Token verification (for GIS / One-Tap buttons)
export const googleTokenLogin = asyncHandler(async (req, res) => {
  const { idToken, credential } = req.body;
  const token = idToken || credential;

  if (!token) {
    throw ApiError.badRequest("idToken or credential is required.");
  }

  const result = await authenticateWithGoogleToken(token);
  res.cookie(REFRESH_COOKIE_NAME, result.refreshToken, refreshCookieOptions());

  return ApiResponse.success(res, {
    data: { user: result.user, accessToken: result.accessToken },
    message: "Google login successful.",
  });
});

