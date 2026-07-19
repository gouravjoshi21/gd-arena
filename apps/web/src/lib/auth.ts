import { SignJWT, jwtVerify } from "jose";

const getJwtSecretKey = (): string => {
  const secret = process.env.JWT_SECRET_KEY;
  if (!secret || secret.length === 0) {
    throw new Error("Environment variable JWT_SECRET_KEY is not set.");
  }
  return secret;
};

/**
 * Signs a JWT token with the given payload.
 */
export const signJwt = async (
  payload: Record<string, string | number | boolean>,
  expiresIn = "7d"
): Promise<string> => {
  const secret = new TextEncoder().encode(getJwtSecretKey());

  return new SignJWT(payload)
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime(expiresIn)
    .sign(secret);
};

/**
 * Verifies a JWT token and returns the payload, or null if invalid.
 */
export const verifyJwt = async (
  token: string
): Promise<Record<string, unknown> | null> => {
  try {
    const secret = new TextEncoder().encode(getJwtSecretKey());
    const { payload } = await jwtVerify(token, secret);
    return payload as Record<string, unknown>;
  } catch {
    return null;
  }
};
