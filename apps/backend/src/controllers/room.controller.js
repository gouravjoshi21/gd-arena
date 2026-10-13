import {
  createRoom,
  getRoom,
  startRoom,
  joinRoom,
  getActiveParticipants,
  getWaitingParticipants,
  reviewParticipant,
} from "../services/room.service.js";
import { asyncHandler } from "../utils/async-handler.js";
import { ApiResponse } from "../utils/api-response.js";
import { ApiError } from "../utils/api-error.js";
import {
  createRoomSchema,
  joinRoomSchema,
  reviewParticipantSchema,
} from "../schemas/room.schema.js";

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
  const room = await createRoom(req.user.id, input);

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

  const message =
    action === "approve"
      ? "Participant approved successfully."
      : "Participant rejected.";

  return ApiResponse.success(res, { data: { participant }, message });
});
