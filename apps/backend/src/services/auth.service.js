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
  const accessToken = await signAccessToken({
    id: user.id,
    email: user.email,
    name: user.name,
    avatarUrl: user.avatarUrl,
    role: user.role ?? null,
  });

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

  if (!user.password) {
    throw ApiError.badRequest(
      "This account was registered using Google. Please log in with Google."
    );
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

// --- Google OAuth ---

function encodeState(data) {
  return Buffer.from(JSON.stringify(data)).toString("base64url");
}

function decodeState(stateStr) {
  try {
    return JSON.parse(Buffer.from(stateStr, "base64url").toString("utf8"));
  } catch {
    return {};
  }
}

function resolveOrigin(reqOrigin) {
  const allowed = (env.CLIENT_ORIGIN || "")
    .split(",")
    .map((o) => o.trim())
    .filter(Boolean);

  if (reqOrigin && (allowed.includes(reqOrigin) || reqOrigin.endsWith(".trycloudflare.com"))) {
    return reqOrigin;
  }
  return env.APP_URL || allowed[0] || "http://localhost:5173";
}

function getGoogleCallbackUrl() {
  if (env.GOOGLE_CALLBACK_URL) {
    return env.GOOGLE_CALLBACK_URL;
  }
  return `${env.BACKEND_URL}/api/auth/google/callback`;
}

/**
 * Constructs the Google OAuth 2.0 authorization URL with encrypted/encoded state.
 */
export function getGoogleAuthUrl({ redirect, origin }) {
  if (!env.GOOGLE_CLIENT_ID) {
    throw ApiError.internal(
      "Google OAuth is not configured. Please set GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET in backend .env."
    );
  }

  const resolvedOrigin = resolveOrigin(origin);
  const state = encodeState({
    origin: resolvedOrigin,
    redirect: redirect || "/profile",
    nonce: Math.random().toString(36).substring(2),
    ts: Date.now(),
  });

  const params = new URLSearchParams({
    client_id: env.GOOGLE_CLIENT_ID,
    redirect_uri: getGoogleCallbackUrl(),
    response_type: "code",
    scope: "openid email profile",
    access_type: "offline",
    prompt: "select_account",
    state,
  });

  return `https://accounts.google.com/o/oauth2/v2/auth?${params.toString()}`;
}

/**
 * Exchanges the Google authorization code for tokens, retrieves the user profile,
 * provisions or updates the user, and issues application JWT & refresh tokens.
 */
export async function handleGoogleCallback({ code, state }) {
  if (!code) {
    throw ApiError.badRequest("Missing authorization code from Google.");
  }

  if (!env.GOOGLE_CLIENT_ID || !env.GOOGLE_CLIENT_SECRET) {
    throw ApiError.internal("Google OAuth credentials are not configured on the server.");
  }

  const stateData = decodeState(state);
  const origin = resolveOrigin(stateData.origin);
  const redirect = stateData.redirect || "/profile";

  // 1. Exchange code for Google tokens
  const tokenResponse = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: {
      "Content-Type": "application/x-www-form-urlencoded",
    },
    body: new URLSearchParams({
      code,
      client_id: env.GOOGLE_CLIENT_ID,
      client_secret: env.GOOGLE_CLIENT_SECRET,
      redirect_uri: getGoogleCallbackUrl(),
      grant_type: "authorization_code",
    }),
  });

  const tokenData = await tokenResponse.json();
  if (!tokenResponse.ok || !tokenData.access_token) {
    console.error("Google token exchange error:", tokenData);
    throw ApiError.badRequest(
      tokenData.error_description || tokenData.error || "Failed to exchange authorization code with Google."
    );
  }

  // 2. Fetch user profile from Google UserInfo endpoint
  const profileResponse = await fetch("https://www.googleapis.com/oauth2/v3/userinfo", {
    headers: {
      Authorization: `Bearer ${tokenData.access_token}`,
    },
  });

  const profile = await profileResponse.json();
  if (!profileResponse.ok || !profile.email) {
    console.error("Google userinfo error:", profile);
    throw ApiError.badRequest("Failed to fetch user profile from Google.");
  }

  // Decode id_token if available for extra claims
  let idTokenPayload = {};
  if (tokenData.id_token) {
    try {
      const parts = tokenData.id_token.split(".");
      if (parts.length >= 2) {
        idTokenPayload = JSON.parse(Buffer.from(parts[1], "base64url").toString("utf8"));
      }
    } catch (_) {}
  }

  const sub = profile.sub || idTokenPayload.sub;
  const email = (profile.email || idTokenPayload.email || "").toLowerCase().trim();

  // Extract name: prioritize profile.name, then idTokenPayload.name, then given_name + family_name
  const googleName =
    profile.name?.trim() ||
    idTokenPayload.name?.trim() ||
    [profile.given_name || idTokenPayload.given_name, profile.family_name || idTokenPayload.family_name]
      .filter(Boolean)
      .join(" ")
      .trim();

  const finalName = googleName || email.split("@")[0];

  const googlePicture =
    profile.picture ||
    idTokenPayload.picture ||
    profile.avatar_url ||
    null;

  // 3. Find or create user
  let user = await prisma.user.findFirst({
    where: {
      OR: [{ googleId: sub }, { email }],
    },
  });

  if (user) {
    const updateData = {};
    if (!user.googleId) {
      updateData.googleId = sub;
    }
    // Update name if Google provided a valid name and either:
    // - user currently has no name or default email prefix
    // - user account is already linked to Google
    if (googleName && (!user.name || user.name === user.email.split("@")[0] || user.name === email || user.googleId === sub)) {
      updateData.name = googleName;
    }
    // Update avatarUrl if Google provides picture and user does not have custom avatarFileId
    if (googlePicture && (!user.avatarUrl || user.avatarUrl.includes("googleusercontent.com") || (!user.avatarFileId && !user.avatarUrl))) {
      updateData.avatarUrl = googlePicture;
    }
    if (Object.keys(updateData).length > 0) {
      user = await prisma.user.update({
        where: { id: user.id },
        data: updateData,
      });
    }
  } else {
    user = await prisma.user.create({
      data: {
        name: finalName,
        email,
        googleId: sub,
        avatarUrl: googlePicture,
        password: null,
      },
    });
  }

  // 4. Issue access token and refresh token
  const tokens = await issueTokens(user);

  return {
    user: toPublicUser(user),
    accessToken: tokens.accessToken,
    refreshToken: tokens.refreshToken,
    origin,
    redirect,
  };
}

/**
 * Verifies a Google ID token directly (for client-side GIS / One-Tap button integrations).
 */
export async function authenticateWithGoogleToken(idToken) {
  if (!idToken) {
    throw ApiError.badRequest("Missing Google ID token.");
  }
  if (!env.GOOGLE_CLIENT_ID) {
    throw ApiError.internal("Google OAuth is not configured on the server.");
  }

  const verifyRes = await fetch(
    `https://oauth2.googleapis.com/tokeninfo?id_token=${encodeURIComponent(idToken)}`
  );
  const payload = await verifyRes.json();

  if (!verifyRes.ok || payload.error) {
    throw ApiError.unauthorized("Invalid or expired Google token.");
  }

  if (payload.aud !== env.GOOGLE_CLIENT_ID) {
    throw ApiError.unauthorized("Token was not issued for this application client.");
  }

  const { sub, picture, given_name, family_name } = payload;
  const email = (payload.email || "").toLowerCase().trim();
  if (!email) {
    throw ApiError.badRequest("Google account does not provide an email address.");
  }

  const googleName =
    payload.name?.trim() ||
    [given_name, family_name].filter(Boolean).join(" ").trim();
  const finalName = googleName || email.split("@")[0];
  const googlePicture = picture || null;

  let user = await prisma.user.findFirst({
    where: {
      OR: [{ googleId: sub }, { email }],
    },
  });

  if (user) {
    const updateData = {};
    if (!user.googleId) updateData.googleId = sub;
    if (googleName && (!user.name || user.name === user.email.split("@")[0] || user.name === email || user.googleId === sub)) {
      updateData.name = googleName;
    }
    if (googlePicture && (!user.avatarUrl || user.avatarUrl.includes("googleusercontent.com") || (!user.avatarFileId && !user.avatarUrl))) {
      updateData.avatarUrl = googlePicture;
    }
    if (Object.keys(updateData).length > 0) {
      user = await prisma.user.update({
        where: { id: user.id },
        data: updateData,
      });
    }
  } else {
    user = await prisma.user.create({
      data: {
        name: finalName,
        email,
        googleId: sub,
        avatarUrl: googlePicture,
        password: null,
      },
    });
  }

  const tokens = await issueTokens(user);
  return { user: toPublicUser(user), ...tokens };
}

