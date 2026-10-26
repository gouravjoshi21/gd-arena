import {
  createRoom,
  getRoom,
  startRoom,
  joinRoom,
  getActiveParticipants,
  getWaitingParticipants,
  reviewParticipant,
  addRoomTranscript,
  getRoomTranscripts,
  endRoom,
  getRoomResults,
} from "../services/room.service.js";
import { asyncHandler } from "../utils/async-handler.js";
import { ApiResponse } from "../utils/api-response.js";
import { ApiError } from "../utils/api-error.js";
import {
  createRoomSchema,
  joinRoomSchema,
  reviewParticipantSchema,
} from "../schemas/room.schema.js";
import { broadcastToRoom } from "../lib/livekit.js";

function validate(schema, body) {
  const result = schema.safeParse(body);
  if (!result.success) {
    throw ApiError.badRequest("Invalid request data", result.error.flatten().fieldErrors);
  }
  return result.data;
}

// POST /api/rooms
export const createRoomHandler = asyncHandler(async (req, res) => {
  const input = validate(createRoomSchema, req.body);
  const room = await createRoom(req.user.id, input, req.user?.role);

  return ApiResponse.created(res, {
    data: { room },
    message: "Room created successfully.",
  });
});

// GET /api/rooms/:code
export const getRoomHandler = asyncHandler(async (req, res) => {
  const room = await getRoom(req.params.code, req.user?.id);

  return ApiResponse.success(res, {
    data: { room },
  });
});

// POST /api/rooms/:code/start
export const startRoomHandler = asyncHandler(async (req, res) => {
  const room = await startRoom(req.user.id, req.params.code);

  return ApiResponse.success(res, {
    data: { room },
    message: "Group discussion started successfully.",
  });
});

// POST /api/rooms/join
export const joinRoomHandler = asyncHandler(async (req, res) => {
  const input = validate(joinRoomSchema, req.body);
  const result = await joinRoom(req.user.id, input.code);

  if (result.participant?.status === "PENDING") {
    void broadcastToRoom(input.code, {
      type: "WAITING_PARTICIPANT_JOINED",
      participant: result.participant,
    });
  }

  return ApiResponse.success(res, {
    data: { room: result.room, participant: result.participant },
    message: "Joined room successfully. Waiting for host approval.",
  });
});

// GET /api/rooms/:code/participants/active
export const getActiveParticipantsHandler = asyncHandler(async (req, res) => {
  const participants = await getActiveParticipants(req.user.id, req.params.code);

  return ApiResponse.success(res, {
    data: { participants },
  });
});

// GET /api/rooms/:code/participants/waiting
export const getWaitingParticipantsHandler = asyncHandler(async (req, res) => {
  const participants = await getWaitingParticipants(req.user.id, req.params.code);

  return ApiResponse.success(res, {
    data: { participants },
  });
});

// PATCH /api/rooms/:code/participants/:participantId
export const reviewParticipantHandler = asyncHandler(async (req, res) => {
  const { action } = validate(reviewParticipantSchema, req.body);
  const participantId = parseInt(req.params.participantId, 10);

  if (isNaN(participantId)) {
    throw ApiError.badRequest("Invalid participant ID.");
  }

  const participant = await reviewParticipant(
    req.user.id,
    req.params.code,
    participantId,
    action
  );

  void broadcastToRoom(req.params.code, {
    type: "WAITING_PARTICIPANT_REVIEWED",
    participantId,
    action,
    participant,
  });

  const message =
    action === "approve"
      ? "Participant approved successfully."
      : "Participant rejected.";

  return ApiResponse.success(res, { data: { participant }, message });
});

// POST /api/rooms/:code/transcripts
export const addRoomTranscriptHandler = asyncHandler(async (req, res) => {
  const { code } = req.params;
  const { text, startMs, endMs, sequence, language, confidence } = req.body;
  if (!text || typeof text !== "string" || !text.trim()) {
    throw ApiError.badRequest("Transcript text is required.");
  }

  const transcript = await addRoomTranscript(req.user.id, code, {
    text,
    startMs,
    endMs,
    sequence,
    language,
    confidence,
  });

  return ApiResponse.created(res, {
    data: { transcript },
    message: "Transcript recorded successfully.",
  });
});

// GET /api/rooms/:code/transcripts
export const getRoomTranscriptsHandler = asyncHandler(async (req, res) => {
  const { code } = req.params;
  const transcripts = await getRoomTranscripts(code);

  return ApiResponse.success(res, {
    data: { transcripts },
  });
});

// POST /api/rooms/:code/end
export const endRoomHandler = asyncHandler(async (req, res) => {
  const result = await endRoom(req.user.id, req.params.code);

  return ApiResponse.success(res, {
    data: result,
    message: "Group discussion concluded and evaluated successfully.",
  });
});

// GET /api/rooms/:code/results
export const getRoomResultsHandler = asyncHandler(async (req, res) => {
  const forceRefresh = req.query.refresh === "true" || req.query.force === "true";
  const results = await getRoomResults(req.params.code, req.user, forceRefresh);

  return ApiResponse.success(res, {
    data: results,
  });
});
