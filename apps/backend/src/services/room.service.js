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
  avatarUrl: true,
  avatarFileId: true,
  role: true,
  createdAt: true,
  updatedAt: true,
};

/**
 * Creates a new room and adds the creator as the HOST participant.
 * Returns the room with participant and host user details.
 */
export async function createRoom(hostId, input, userRole = null) {
  const code = await generateUniqueRoomCode();

  // If created by an ADMIN, automatically approve the room
  let isAdmin = userRole === "ADMIN";
  if (!isAdmin) {
    const hostUser = await prisma.user.findUnique({
      where: { id: hostId },
      select: { role: true },
    });
    if (hostUser?.role === "ADMIN") {
      isAdmin = true;
    }
  }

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
        approvalStatus: isAdmin ? "APPROVED" : "PENDING",
        approvedAt: isAdmin ? new Date() : null,
        approvedById: isAdmin ? hostId : null,
      },
    });

    await tx.participant.create({
      data: {
        roomId: newRoom.id,
        userId: hostId,
        role: "HOST",
        status: "ACTIVE",
        joinedAt: new Date(),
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
 * Returns room details with host information by room code.
 * If userId is provided, attaches the user's participant status.
 */
export async function getRoom(code, userId = null) {
  const room = await prisma.room.findUnique({
    where: { code },
    include: {
      host: { select: publicUserSelect },
    },
  });

  if (!room) {
    throw ApiError.notFound("Room not found.");
  }

  let myParticipant = null;
  if (userId) {
    myParticipant = await prisma.participant.findUnique({
      where: { roomId_userId: { roomId: room.id, userId } },
      include: { user: { select: publicUserSelect } },
    });
  }

  return {
    ...room,
    myParticipant,
  };
}

/**
 * Starts the discussion room.
 * Can ONLY be triggered by the host.
 * Sets room status to ACTIVE and startedAt to current time in database.
 */
export async function startRoom(userId, code) {
  const room = await prisma.room.findUnique({
    where: { code },
    include: { host: { select: publicUserSelect } },
  });

  if (!room) {
    throw ApiError.notFound("Room not found.");
  }

  if (room.hostId !== userId) {
    throw ApiError.forbidden("Only the host can start the group discussion.");
  }

  if (room.approvalStatus !== "APPROVED") {
    throw ApiError.forbidden("This group discussion must be approved by an administrator before it can be started.");
  }

  if (room.status === "COMPLETED" || room.status === "CANCELED") {
    throw ApiError.badRequest("This discussion room has already concluded or was canceled.");
  }

  const updatedRoom = await prisma.room.update({
    where: { id: room.id },
    data: {
      status: "ACTIVE",
      startedAt: room.startedAt ?? new Date(),
    },
    include: {
      host: { select: publicUserSelect },
    },
  });

  let myParticipant = await prisma.participant.findUnique({
    where: { roomId_userId: { roomId: updatedRoom.id, userId } },
    include: { user: { select: publicUserSelect } },
  });

  return {
    ...updatedRoom,
    myParticipant,
  };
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

  if (room.approvalStatus !== "APPROVED") {
    throw ApiError.forbidden("This group discussion is pending administrator approval.");
  }

  if (room.status === "COMPLETED") {
    throw ApiError.badRequest("This GD has already completed.");
  }

  if (room.status === "CANCELED") {
    throw ApiError.badRequest("This room has been canceled.");
  }

  // Check if the user already has a participant record for this room.
  let existing = await prisma.participant.findUnique({
    where: { roomId_userId: { roomId: room.id, userId } },
    include: { user: { select: publicUserSelect } },
  });

  // If the user is the host of the room, permit direct access without throwing error
  if (room.hostId === userId || existing?.role === "HOST") {
    if (!existing) {
      existing = await prisma.participant.create({
        data: {
          roomId: room.id,
          userId,
          role: "HOST",
          status: "ACTIVE",
        },
        include: { user: { select: publicUserSelect } },
      });
    }
    return { room, participant: existing };
  }

  if (existing) {
    if (existing.status === "REMOVED") {
      throw ApiError.forbidden("You were removed from this discussion room and cannot rejoin.");
    }

    // If already active/approved, return participant record directly
    if (existing.status === "ACTIVE") {
      return { room, participant: existing };
    }

    // If already pending approval, return participant record for waiting room
    if (existing.status === "PENDING") {
      return { room, participant: existing };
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

    return { room, participant: existing };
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

/**
 * Appends a new transcript turn record for an active room participant.
 */
export async function addRoomTranscript(userId, code, data) {
  const room = await prisma.room.findUnique({
    where: { code },
    select: { id: true, status: true },
  });
  if (!room) {
    throw ApiError.notFound("Room not found.");
  }

  // Find the participant entry for this user in this room
  const participant = await prisma.participant.findUnique({
    where: { roomId_userId: { roomId: room.id, userId } },
    select: { id: true },
  });

  if (!participant) {
    throw ApiError.forbidden("Participant not found in this room.");
  }

  const count = await prisma.transcript.count({ where: { roomId: room.id } });
  const sequence = data.sequence ?? count + 1;

  const transcript = await prisma.transcript.create({
    data: {
      roomId: room.id,
      participantId: participant.id,
      sequence,
      startMs: Math.round(data.startMs || 0),
      endMs: Math.round(data.endMs || 0),
      text: data.text.trim(),
      language: data.language || "en",
      confidence: data.confidence !== undefined && data.confidence !== null ? data.confidence : null,
    },
    include: {
      participant: {
        select: {
          id: true,
          role: true,
          user: { select: { id: true, name: true, email: true } },
        },
      },
    },
  });

  return transcript;
}

/**
 * Returns all transcripts for a room in chronological sequence order.
 */
export async function getRoomTranscripts(code) {
  const room = await prisma.room.findUnique({
    where: { code },
    select: { id: true },
  });
  if (!room) {
    throw ApiError.notFound("Room not found.");
  }

  return prisma.transcript.findMany({
    where: { roomId: room.id },
    orderBy: { sequence: "asc" },
    include: {
      participant: {
        select: {
          id: true,
          role: true,
          user: { select: { id: true, name: true, email: true } },
        },
      },
    },
  });
}
