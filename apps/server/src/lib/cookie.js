import { env, isProduction } from "../config/env.js";

export const REFRESH_COOKIE_NAME = "refresh_token";

/** Cookie options for setting the refresh token (httpOnly, scoped to /api/auth). */
export function refreshCookieOptions() {
  return {
    httpOnly: true,
    secure: isProduction,
    sameSite: "lax",
    path: "/api/auth",
    maxAge: env.REFRESH_TOKEN_EXPIRY_DAYS * 24 * 60 * 60 * 1000,
  };
}

/** Cookie options for clearing the refresh token (must match set options). */
export function clearRefreshCookieOptions() {
  return {
    httpOnly: true,
    secure: isProduction,
    sameSite: "lax",
    path: "/api/auth",
  };
}
