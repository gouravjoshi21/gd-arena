import { AccessToken } from "livekit-server-sdk";
import { env } from "../config/env.js";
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

  // Create access token
  const at = new AccessToken(env.LIVEKIT_API_KEY, env.LIVEKIT_API_SECRET, {
    identity: username,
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
