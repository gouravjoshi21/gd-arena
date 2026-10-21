import { SignJWT, jwtVerify } from "jose";
import { env } from "../config/env.js";

function getSecret() {
  const secret = env.JWT_SECRET_KEY;
  if (!secret) {
    throw new Error("JWT_SECRET_KEY is not set.");
  }
  return new TextEncoder().encode(secret);
}

/**
 * Signs a short-lived access token (JWT) used to authenticate API requests.
 */
export async function signAccessToken(
  payload,
  expiresIn = env.ACCESS_TOKEN_EXPIRY
) {
  return new SignJWT({ ...payload })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime(expiresIn)
    .sign(getSecret());
}

/**
 * Verifies an access token and returns its payload, or null if invalid/expired.
 */
export async function verifyAccessToken(token) {
  try {
    const { payload } = await jwtVerify(token, getSecret());
    return {
      id: Number(payload.id),
      email: String(payload.email),
      name: payload.name ? String(payload.name) : undefined,
      avatarUrl: payload.avatarUrl ? String(payload.avatarUrl) : undefined,
      role: payload.role ?? null,
    };
  } catch {
    return null;
  }
}
