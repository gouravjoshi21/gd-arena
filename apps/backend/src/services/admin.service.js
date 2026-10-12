import { prisma } from "../lib/prisma.js";

/**
 * Return all ACTIVE rooms with host info and active participant count.
 */
export async function getActiveRooms() {
  return prisma.room.findMany({
    where: { status: "ACTIVE" },
    select: {
      id: true,
      code: true,
      name: true,
      topic: true,
      status: true,
      startedAt: true,
      createdAt: true,
      host: { select: { id: true, name: true, email: true } },
      _count: { select: { participants: { where: { status: "ACTIVE" } } } },
    },
    orderBy: { startedAt: "desc" },
  });
}

/**
 * Return all COMPLETED or CANCELED rooms with host info and participant count.
 * Note: participants in ended rooms have status LEFT, so we omit the status
 * filter here — unlike getActiveRooms where we only want currently ACTIVE seats.
 */
export async function getCompletedRooms() {
  return prisma.room.findMany({
    where: { status: { in: ["COMPLETED", "CANCELED"] } },
    select: {
      id: true,
      code: true,
      name: true,
      topic: true,
      status: true,
      startedAt: true,
      endedAt: true,
      createdAt: true,
      host: { select: { id: true, name: true, email: true } },
      _count: { select: { participants: true } },
    },
    orderBy: { endedAt: "desc" },
  });
}

/**
 * Return all transcripts for a room identified by its code, ordered by sequence ASC.
 * Returns null if the room does not exist.
 */
export async function getRoomTranscripts(code) {
  const room = await prisma.room.findUnique({
    where: { code },
    select: { id: true },
  });
  if (!room) return null;

  return prisma.transcript.findMany({
    where: { roomId: room.id },
    orderBy: { sequence: "asc" },
    select: {
      id: true,
      sequence: true,
      startMs: true,
      endMs: true,
      text: true,
      language: true,
      // confidence is Prisma.Decimal | null at the DB layer; res.json() serialises
      // it to a plain JSON number, so the client correctly receives number | null.
      confidence: true,
      createdAt: true,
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

/**
 * Return a room's id and status by its code (used for SSE status checks).
 */
export async function getRoomByCode(code) {
  return prisma.room.findUnique({
    where: { code },
    select: { id: true, status: true },
  });
}

/**
 * Return transcripts with sequence > lastSequence for SSE incremental polling.
 */
export async function getNewTranscripts(roomId, lastSequence) {
  return prisma.transcript.findMany({
    where: { roomId, sequence: { gt: lastSequence } },
    orderBy: { sequence: "asc" },
    select: {
      id: true,
      sequence: true,
      startMs: true,
      endMs: true,
      text: true,
      language: true,
      confidence: true,
      createdAt: true,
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
