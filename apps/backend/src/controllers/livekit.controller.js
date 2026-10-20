import { AccessToken } from "livekit-server-sdk";
import { env } from "../config/env.js";
import { prisma } from "../lib/prisma.js";
import { verifyAccessToken } from "../lib/jwt.js";
import { ApiResponse } from "../utils/api-response.js";
import { ApiError } from "../utils/api-error.js";
import { asyncHandler } from "../utils/async-handler.js";

/**
 * Controller for LiveKit audio/video session management and token generation.
 */

export const getLiveKitToken = asyncHandler(async (req, res) => {
  const room = (req.query.room || req.body?.room || "arena-room-1").toString().trim();
  const username = (
    req.query.username ||
    req.body?.username ||
    `User-${Math.floor(1000 + Math.random() * 9000)}`
  )
    .toString()
    .trim();

  if (!env.LIVEKIT_URL || !env.LIVEKIT_API_KEY || !env.LIVEKIT_API_SECRET) {
    throw ApiError.badRequest(
      "LiveKit credentials not configured on the backend. Please add LIVEKIT_URL, LIVEKIT_API_KEY, and LIVEKIT_API_SECRET to apps/backend/.env"
    );
  }

  const authHeader = req.headers.authorization;
  let authUser = null;
  if (authHeader?.startsWith("Bearer ")) {
    const tokenStr = authHeader.slice("Bearer ".length).trim();
    try {
      authUser = await verifyAccessToken(tokenStr);
    } catch {
      // Token expired or invalid
    }
  }

  // Guard: if room is a registered GD Arena room in database, enforce host/approval checks
  const dbRoom = await prisma.room.findUnique({
    where: { code: room },
  });

  if (dbRoom) {
    if (dbRoom.approvalStatus !== "APPROVED") {
      throw ApiError.forbidden("This discussion room must be approved by an administrator before anyone can enter.");
    }

    if (!authUser) {
      throw ApiError.unauthorized("Authentication required to join this discussion room.");
    }

    let participant = await prisma.participant.findUnique({
      where: { roomId_userId: { roomId: dbRoom.id, userId: authUser.id } },
    });

    // Host is always allowed
    if (dbRoom.hostId !== authUser.id) {
      if (!participant || participant.status !== "ACTIVE") {
        throw ApiError.forbidden("You must be approved by the host before entering this discussion room.");
      }
    }
  }

  // Resolve actual participant ID for identity, while keeping name as display username
  let participantIdentity = username;
  if (dbRoom && authUser) {
    const participantRecord = await prisma.participant.findUnique({
      where: { roomId_userId: { roomId: dbRoom.id, userId: authUser.id } },
    });
    if (participantRecord) {
      participantIdentity = String(participantRecord.id);
    } else {
      participantIdentity = String(authUser.id);
    }
  }

  // Create access token with actual ID as identity and display name as name
  const at = new AccessToken(env.LIVEKIT_API_KEY, env.LIVEKIT_API_SECRET, {
    identity: participantIdentity,
    name: username,
  });

  at.addGrant({
    roomJoin: true,
    room,
    canPublish: true,
    canSubscribe: true,
    canPublishData: true,
  });

  const token = await at.toJwt();

  return ApiResponse.success(res, {
    message: "LiveKit access token generated successfully.",
    data: {
      token,
      url: env.LIVEKIT_URL,
      room,
      username,
      identity: participantIdentity,
    },
  });
});

export const getLiveKitStatus = asyncHandler(async (_req, res) => {
  const isConfigured = Boolean(
    env.LIVEKIT_URL && env.LIVEKIT_API_KEY && env.LIVEKIT_API_SECRET
  );

  return ApiResponse.success(res, {
    data: {
      isConfigured,
      serverUrl: isConfigured ? env.LIVEKIT_URL : null,
    },
  });
});
