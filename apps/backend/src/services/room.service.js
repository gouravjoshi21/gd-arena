import crypto from "crypto";
import { prisma } from "../lib/prisma.js";
import { ApiError } from "../utils/api-error.js";

const CODE_LENGTH = 8;
const CODE_CHARSET = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789";
const MAX_CODE_RETRIES = 10;

/**
 * Generates a random alphanumeric room code and retries until a unique one is
 * found. Throws if it cannot find one after MAX_CODE_RETRIES attempts.
 */
async function generateUniqueRoomCode() {
  for (let attempt = 0; attempt < MAX_CODE_RETRIES; attempt++) {
    const bytes = crypto.randomBytes(CODE_LENGTH);
    const code = Array.from(bytes)
      .map((b) => CODE_CHARSET[b % CODE_CHARSET.length])
      .join("");

    const existing = await prisma.room.findUnique({ where: { code } });
    if (!existing) {
      return code;
    }
  }
  throw ApiError.internal("Could not generate a unique room code. Please try again.");
}

// Reusable select for public user fields (never exposes password).
const publicUserSelect = {
  id: true,
  name: true,
  email: true,
  avatarFileId: true,
  role: true,
  createdAt: true,
  updatedAt: true,
};

/**
 * Creates a new room and adds the creator as the HOST participant.
 * Returns the room with participant and host user details.
 */
export async function createRoom(hostId, input) {
  const code = await generateUniqueRoomCode();

  const room = await prisma.$transaction(async (tx) => {
    const newRoom = await tx.room.create({
      data: {
        hostId,
        code,
        name: input.name,
        topic: input.topic,
        description: input.description ?? null,
        duration: input.duration,
        status: "WAITING",
      },
    });

    await tx.participant.create({
      data: {
        roomId: newRoom.id,
        userId: hostId,
        role: "HOST",
        status: "ACTIVE",
      },
    });

    return newRoom;
  });

  // Fetch the full room with host details for the response.
  const fullRoom = await prisma.room.findUnique({
    where: { id: room.id },
    include: {
      host: { select: publicUserSelect },
    },
  });

  return fullRoom;
}

/**
 * Joins a room by its code.
 *
 * Rules:
 * - COMPLETED / CANCELED rooms are blocked.
 * - Host re-joining returns a 400 with a clear message.
 * - Duplicate join (non-host) returns a 400.
 * - Otherwise creates a Participant record with status PENDING.
 * - Returns the participant record with room and user details.
 */
export async function joinRoom(userId, code) {
  const room = await prisma.room.findUnique({
    where: { code },
    include: { host: { select: publicUserSelect } },
  });

  if (!room) {
    throw ApiError.notFound("Room not found.");
  }

  if (room.status === "COMPLETED") {
    throw ApiError.badRequest("This GD has already completed.");
  }

  if (room.status === "CANCELED") {
    throw ApiError.badRequest("This room has been canceled.");
  }

  // Check if the user already has a participant record for this room.
  const existing = await prisma.participant.findUnique({
    where: { roomId_userId: { roomId: room.id, userId } },
  });

  if (existing) {
    if (existing.role === "HOST") {
      throw ApiError.badRequest("You are the host of this room.");
    }
    // Allow re-join after rejection or having left by resetting status to PENDING.
    if (existing.status === "REJECTED" || existing.status === "LEFT") {
      const participant = await prisma.participant.update({
        where: { id: existing.id },
        data: { status: "PENDING" },
        include: { user: { select: publicUserSelect } },
      });
      return { room, participant };
    }
    throw ApiError.badRequest("You have already joined this room.");
  }

  const participant = await prisma.participant.create({
    data: {
      roomId: room.id,
      userId,
      role: "PARTICIPANT",
      status: "PENDING",
    },
    include: {
      user: { select: publicUserSelect },
    },
  });

  return { room, participant };
}

/**
 * Returns all ACTIVE participants for a room identified by its code.
 * Accessible to any authenticated user who is a participant of the room.
 */
export async function getActiveParticipants(userId, code) {
  const room = await prisma.room.findUnique({ where: { code } });

  if (!room) {
    throw ApiError.notFound("Room not found.");
  }

  const requester = await prisma.participant.findUnique({
    where: { roomId_userId: { roomId: room.id, userId } },
  });

  if (!requester) {
    throw ApiError.forbidden("You are not a participant of this room.");
  }

  const participants = await prisma.participant.findMany({
    where: { roomId: room.id, status: "ACTIVE" },
    include: { user: { select: publicUserSelect } },
    orderBy: { joinedAt: "asc" },
  });

  return participants;
}

/**
 * Returns all PENDING participants for a room identified by its code.
 * Accessible to any authenticated user who is a participant of the room.
 */
export async function getWaitingParticipants(userId, code) {
  const room = await prisma.room.findUnique({ where: { code } });

  if (!room) {
    throw ApiError.notFound("Room not found.");
  }

  // Any participant of the room (PENDING, ACTIVE, HOST) can view the waiting list.
  const requester = await prisma.participant.findUnique({
    where: { roomId_userId: { roomId: room.id, userId } },
  });

  if (!requester) {
    throw ApiError.forbidden("You are not a participant of this room.");
  }

  const participants = await prisma.participant.findMany({
    where: { roomId: room.id, status: "PENDING" },
    include: { user: { select: publicUserSelect } },
    orderBy: { createdAt: "asc" },
  });

  return participants;
}

/**
 * Allows the host to approve or reject a PENDING participant.
 *
 * - approve → status becomes ACTIVE, joinedAt is set
 * - reject  → status becomes REJECTED
 * - Only the host can perform this action.
 * - Only PENDING participants can be acted on.
 */
export async function reviewParticipant(hostId, code, participantId, action) {
  const room = await prisma.room.findUnique({ where: { code } });

  if (!room) {
    throw ApiError.notFound("Room not found.");
  }

  if (room.hostId !== hostId) {
    throw ApiError.forbidden("Only the host can approve or reject participants.");
  }

  const participant = await prisma.participant.findUnique({
    where: { id: participantId },
    include: { user: { select: publicUserSelect } },
  });

  if (!participant || participant.roomId !== room.id) {
    throw ApiError.notFound("Participant not found in this room.");
  }

  if (participant.status !== "PENDING") {
    throw ApiError.badRequest(
      `Participant is not in a pending state (current status: ${participant.status.toLowerCase()}).`
    );
  }

  const updated = await prisma.participant.update({
    where: { id: participantId },
    data:
      action === "approve"
        ? { status: "ACTIVE", joinedAt: new Date() }
        : { status: "REJECTED" },
    include: { user: { select: publicUserSelect } },
  });

  return updated;
}
