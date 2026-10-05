import bcrypt from "bcryptjs";

const SALT_ROUNDS = 12;

/** Hashes a plaintext password (bcrypt, 12 rounds — matches the web app). */
export async function hashPassword(plain) {
  return bcrypt.hash(plain, SALT_ROUNDS);
}

/** Compares a plaintext password against a stored bcrypt hash. */
export async function comparePassword(plain, hash) {
  return bcrypt.compare(plain, hash);
}
