import crypto from "crypto";

/**
 * Generates a high-entropy opaque token. Returns the raw token (to send to the
 * client) and a SHA-256 hash (to persist in the DB). Storing only the hash means
 * a DB leak never exposes usable tokens.
 */
export function generateOpaqueToken() {
  const raw = crypto.randomBytes(32).toString("hex");
  return { raw, hash: hashToken(raw) };
}

/** Hashes a token with SHA-256 (used to look up stored tokens). */
export function hashToken(raw) {
  return crypto.createHash("sha256").update(raw).digest("hex");
}

/** Computes the expiry timestamp `days` from now. */
export function expiryFromNow(days) {
  return new Date(Date.now() + days * 24 * 60 * 60 * 1000);
}

/** Computes the expiry timestamp `minutes` from now. */
export function expiryFromNowMinutes(minutes) {
  return new Date(Date.now() + minutes * 60 * 1000);
}
