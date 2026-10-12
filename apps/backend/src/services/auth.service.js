import { prisma } from "../lib/prisma.js";
import { ApiError } from "../utils/api-error.js";
import { env } from "../config/env.js";
import { hashPassword, comparePassword } from "../lib/password.js";
import { signAccessToken } from "../lib/jwt.js";
import {
  generateOpaqueToken,
  hashToken,
  expiryFromNow,
  expiryFromNowMinutes,
} from "../lib/token.js";
import { sendPasswordResetEmail } from "./email.service.js";

// Strips the password hash so it never leaves the service layer.
function toPublicUser(user) {
  const { password: _password, ...rest } = user;
  return rest;
}

/**
 * Issues an access token (short-lived JWT) and persists a new refresh token
 * (hashed) for the given user.
 */
async function issueTokens(user) {
  const accessToken = await signAccessToken({ id: user.id, email: user.email, role: user.role ?? null });

  const { raw, hash } = generateOpaqueToken();
  await prisma.refreshToken.create({
    data: {
      token: hash,
      userId: user.id,
      expiresAt: expiryFromNow(env.REFRESH_TOKEN_EXPIRY_DAYS),
    },
  });

  return { accessToken, refreshToken: raw };
}

// --- Registration ---

export async function registerUser(input) {
  const existing = await prisma.user.findUnique({
    where: { email: input.email },
  });
  if (existing) {
    throw ApiError.badRequest("An account with this email already exists.");
  }

  const hashedPassword = await hashPassword(input.password);
  const name = input.name?.trim() || input.email.split("@")[0];

  const user = await prisma.user.create({
    data: {
      name,
      email: input.email,
      password: hashedPassword,
    },
  });

  const tokens = await issueTokens(user);
  return { user: toPublicUser(user), ...tokens };
}

// --- Login ---

export async function loginUser(input) {
  const user = await prisma.user.findUnique({ where: { email: input.email } });
  if (!user) {
    // Same message for both failure cases to avoid email enumeration.
    throw ApiError.badRequest("Invalid email or password.");
  }

  const match = await comparePassword(input.password, user.password);
  if (!match) {
    throw ApiError.badRequest("Invalid email or password.");
  }

  const tokens = await issueTokens(user);
  return { user: toPublicUser(user), ...tokens };
}

// --- Refresh (with rotation) ---

export async function refreshAccessToken(rawRefreshToken) {
  const hash = hashToken(rawRefreshToken);
  const stored = await prisma.refreshToken.findUnique({
    where: { token: hash },
    include: { user: true },
  });

  if (!stored || stored.revokedAt) {
    throw ApiError.unauthorized("Invalid or expired refresh token.");
  }

  if (stored.expiresAt.getTime() < Date.now()) {
    await prisma.refreshToken.update({
      where: { id: stored.id },
      data: { revokedAt: new Date() },
    });
    throw ApiError.unauthorized("Invalid or expired refresh token.");
  }

  // Rotation: invalidate the used token and issue a fresh one.
  await prisma.refreshToken.update({
    where: { id: stored.id },
    data: { revokedAt: new Date() },
  });

  const tokens = await issueTokens(stored.user);
  return { user: toPublicUser(stored.user), ...tokens };
}

// --- Logout ---

export async function logoutUser(rawRefreshToken) {
  const hash = hashToken(rawRefreshToken);
  const stored = await prisma.refreshToken.findUnique({
    where: { token: hash },
  });
  if (stored) {
    await prisma.refreshToken.delete({ where: { id: stored.id } });
  }
}

// --- Forgot password ---

export async function forgotPassword(input) {
  const user = await prisma.user.findUnique({
    where: { email: input.email },
  });

  // Don't reveal whether the email exists — always respond the same way.
  if (!user) {
    return;
  }

  const { raw, hash } = generateOpaqueToken();

  // email is the primary key, so upserting replaces any prior pending request.
  await prisma.passwordResetToken.upsert({
    where: { email: user.email },
    create: {
      email: user.email,
      token: hash,
      expiresAt: expiryFromNowMinutes(60),
    },
    update: {
      token: hash,
      expiresAt: expiryFromNowMinutes(60),
    },
  });

  const resetLink = `${env.APP_URL}/reset-password?token=${raw}`;
  await sendPasswordResetEmail(user.email, resetLink);
}

// --- Reset password ---

export async function resetPassword(input) {
  const hash = hashToken(input.token);
  const stored = await prisma.passwordResetToken.findUnique({
    where: { token: hash },
  });

  if (!stored) {
    throw ApiError.badRequest("Invalid or expired reset token.");
  }

  if (stored.expiresAt.getTime() < Date.now()) {
    await prisma.passwordResetToken.delete({
      where: { email: stored.email },
    });
    throw ApiError.badRequest("Invalid or expired reset token.");
  }

  const user = await prisma.user.findUnique({
    where: { email: stored.email },
  });
  if (!user) {
    throw ApiError.badRequest("Invalid or expired reset token.");
  }

  const hashedPassword = await hashPassword(input.password);
  await prisma.$transaction([
    prisma.user.update({
      where: { id: user.id },
      data: { password: hashedPassword },
    }),
    // Single-use: consume the token.
    prisma.passwordResetToken.delete({ where: { email: stored.email } }),
    // Invalidate any active sessions for this user.
    prisma.refreshToken.deleteMany({ where: { userId: user.id } }),
  ]);
}
