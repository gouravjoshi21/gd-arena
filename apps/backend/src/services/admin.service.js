import { prisma } from "../lib/prisma.js";
import { ApiError } from "../utils/api-error.js";
import { reconcileActiveRooms } from "./room.service.js";

/**
 * Return system overview metrics and statistics for the admin dashboard.
 */
export async function getAdminOverview() {
  // Reconcile and clean up abandoned/expired rooms first
  await reconcileActiveRooms().catch(() => {});

  const ninetyDaysAgo = new Date();
  ninetyDaysAgo.setDate(ninetyDaysAgo.getDate() - 90);

  const [
    totalUsers,
    totalRooms,
    pendingRooms,
    activeRooms,
    completedRooms,
    recentPending,
    recentUsers,
    recentRoomsForTrends,
    recentParticipantsForTrends,
  ] = await Promise.all([
    prisma.user.count(),
    prisma.room.count(),
    prisma.room.count({ where: { approvalStatus: "PENDING" } }),
    prisma.room.count({ where: { status: "ACTIVE" } }),
    prisma.room.count({ where: { status: "COMPLETED" } }),
    prisma.room.findMany({
      where: { approvalStatus: "PENDING" },
      select: {
        id: true,
        code: true,
        name: true,
        topic: true,
        duration: true,
        status: true,
        approvalStatus: true,
        createdAt: true,
        host: { select: { id: true, name: true, email: true, avatarUrl: true } },
      },
      orderBy: { createdAt: "desc" },
      take: 6,
    }),
    prisma.user.findMany({
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        avatarUrl: true,
        createdAt: true,
      },
      orderBy: { createdAt: "desc" },
      take: 5,
    }),
    prisma.room.findMany({
      where: { createdAt: { gte: ninetyDaysAgo } },
      select: { createdAt: true },
    }),
    prisma.participant.findMany({
      where: { createdAt: { gte: ninetyDaysAgo } },
      select: { createdAt: true },
    }),
  ]);

  // Aggregate real daily counts for the last 90 days
  const dateMap = new Map();
  const now = new Date();
  for (let i = 89; i >= 0; i--) {
    const d = new Date(now);
    d.setDate(d.getDate() - i);
    const dateStr = d.toISOString().split("T")[0];
    dateMap.set(dateStr, { date: dateStr, discussions: 0, participants: 0 });
  }

  for (const r of recentRoomsForTrends) {
    const dateStr = new Date(r.createdAt).toISOString().split("T")[0];
    if (dateMap.has(dateStr)) {
      dateMap.get(dateStr).discussions += 1;
    }
  }

  for (const p of recentParticipantsForTrends) {
    const dateStr = new Date(p.createdAt).toISOString().split("T")[0];
    if (dateMap.has(dateStr)) {
      dateMap.get(dateStr).participants += 1;
    }
  }

  const activityTrends = Array.from(dateMap.values());

  return {
    metrics: {
      totalUsers,
      totalRooms,
      pendingRooms,
      activeRooms,
      completedRooms,
    },
    activityTrends,
    recentPending,
    recentUsers,
  };
}

/**
 * Return paginated/filtered list of users with hosted & participated counts.
 */
export async function getAllUsers({ search, role, page = 1, limit = 50 }) {
  const skip = (Math.max(1, page) - 1) * limit;

  const where = {};
  if (search) {
    where.OR = [
      { name: { contains: search } },
      { email: { contains: search } },
    ];
  }
  if (role) {
    where.role = role === "USER" ? null : role;
  }

  const [users, total] = await Promise.all([
    prisma.user.findMany({
      where,
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        avatarUrl: true,
        avatarFileId: true,
        createdAt: true,
        updatedAt: true,
        _count: {
          select: {
            rooms: true,
            participants: true,
          },
        },
      },
      orderBy: { createdAt: "desc" },
      skip,
      take: limit,
    }),
    prisma.user.count({ where }),
  ]);

  return {
    users,
    total,
    page,
    limit,
    totalPages: Math.ceil(total / limit),
  };
}

/**
 * Return detailed information for a single user including their hosted & joined rooms.
 */
export async function getUserDetails(userId) {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: {
      id: true,
      name: true,
      email: true,
      role: true,
      avatarUrl: true,
      avatarFileId: true,
      createdAt: true,
      updatedAt: true,
      rooms: {
        select: {
          id: true,
          code: true,
          name: true,
          topic: true,
          duration: true,
          status: true,
          approvalStatus: true,
          createdAt: true,
          startedAt: true,
          endedAt: true,
          _count: { select: { participants: true } },
        },
        orderBy: { createdAt: "desc" },
      },
      participants: {
        select: {
          id: true,
          role: true,
          status: true,
          joinedAt: true,
          leftAt: true,
          room: {
            select: {
              id: true,
              code: true,
              name: true,
              topic: true,
              status: true,
              approvalStatus: true,
              createdAt: true,
            },
          },
        },
        orderBy: { createdAt: "desc" },
      },
    },
  });

  if (!user) {
    throw ApiError.notFound("User not found.");
  }

  return user;
}

/**
 * Update user role (e.g. promote to ADMIN or demote to USER).
 */
export async function updateUserRole(userId, newRole) {
  const user = await prisma.user.findUnique({ where: { id: userId } });
  if (!user) {
    throw ApiError.notFound("User not found.");
  }

  const updatedUser = await prisma.user.update({
    where: { id: userId },
    data: { role: newRole === "USER" ? null : newRole },
    select: {
      id: true,
      name: true,
      email: true,
      role: true,
      updatedAt: true,
    },
  });

  return updatedUser;
}

/**
 * Return paginated/filtered list of all rooms with host info and counts.
 */
export async function getAllRooms({ search, status, approvalStatus, page = 1, limit = 50 }) {
  await reconcileActiveRooms().catch(() => {});
  const skip = (Math.max(1, page) - 1) * limit;

  const where = {};
  if (status) {
    where.status = status;
  }
  if (approvalStatus) {
    where.approvalStatus = approvalStatus;
  }
  if (search) {
    where.OR = [
      { name: { contains: search } },
      { topic: { contains: search } },
      { code: { contains: search } },
      { host: { name: { contains: search } } },
      { host: { email: { contains: search } } },
    ];
  }

  const [rooms, total] = await Promise.all([
    prisma.room.findMany({
      where,
      select: {
        id: true,
        code: true,
        name: true,
        topic: true,
        description: true,
        duration: true,
        status: true,
        approvalStatus: true,
        approvedAt: true,
        rejectionReason: true,
        createdAt: true,
        startedAt: true,
        endedAt: true,
        host: { select: { id: true, name: true, email: true, avatarUrl: true, avatarFileId: true } },
        approvedBy: { select: { id: true, name: true, email: true } },
        _count: {
          select: {
            participants: true,
            transcripts: true,
          },
        },
      },
      orderBy: { createdAt: "desc" },
      skip,
      take: limit,
    }),
    prisma.room.count({ where }),
  ]);

  return {
    rooms,
    total,
    page,
    limit,
    totalPages: Math.ceil(total / limit),
  };
}

/**
 * Return complete room details including participants, host, and approval info.
 */
export async function getRoomDetails(codeOrId) {
  const where = isNaN(Number(codeOrId))
    ? { code: String(codeOrId) }
    : { id: Number(codeOrId) };

  const room = await prisma.room.findUnique({
    where,
    include: {
      host: { select: { id: true, name: true, email: true, avatarUrl: true, avatarFileId: true } },
      approvedBy: { select: { id: true, name: true, email: true } },
      participants: {
        include: {
          user: { select: { id: true, name: true, email: true, avatarUrl: true, avatarFileId: true } },
        },
        orderBy: { joinedAt: "asc" },
      },
      _count: {
        select: {
          transcripts: true,
        },
      },
    },
  });

  if (!room) {
    throw ApiError.notFound("Room not found.");
  }

  return room;
}

/**
 * Approve or reject a discussion room.
 */
export async function reviewRoomApproval(code, { action, reason }, adminId) {
  const room = await prisma.room.findUnique({
    where: { code },
  });

  if (!room) {
    throw ApiError.notFound("Room not found.");
  }

  const isApprove = action === "APPROVE";

  const updatedRoom = await prisma.room.update({
    where: { id: room.id },
    data: {
      approvalStatus: isApprove ? "APPROVED" : "REJECTED",
      approvedAt: isApprove ? new Date() : null,
      approvedById: adminId,
      rejectionReason: isApprove ? null : (reason || "Rejected by administrator"),
    },
    include: {
      host: { select: { id: true, name: true, email: true } },
      approvedBy: { select: { id: true, name: true, email: true } },
    },
  });

  return updatedRoom;
}

/**
 * Return all ACTIVE rooms with host info and active participant count.
 */
export async function getActiveRooms() {
  await reconcileActiveRooms().catch(() => {});
  return prisma.room.findMany({
    where: { status: "ACTIVE" },
    select: {
      id: true,
      code: true,
      name: true,
      topic: true,
      status: true,
      approvalStatus: true,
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
      approvalStatus: true,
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

/**
 * Delete a user and cascade associated records.
 * Prevents an admin from deleting their own account.
 */
export async function deleteUser(userId, currentAdminId) {
  if (Number(userId) === Number(currentAdminId)) {
    throw ApiError.badRequest("You cannot delete your own admin account.");
  }

  const user = await prisma.user.findUnique({
    where: { id: userId },
  });

  if (!user) {
    throw ApiError.notFound("User not found.");
  }

  await prisma.user.delete({
    where: { id: userId },
  });

  return { id: userId };
}

/**
 * Delete a room identified by its code or id and cascade associated records.
 */
export async function deleteRoom(codeOrId) {
  const where = isNaN(Number(codeOrId))
    ? { code: String(codeOrId) }
    : { id: Number(codeOrId) };

  const room = await prisma.room.findUnique({
    where,
    select: { id: true, code: true },
  });

  if (!room) {
    throw ApiError.notFound("Room not found.");
  }

  await prisma.room.delete({
    where: { id: room.id },
  });

  return { id: room.id, code: room.code };
}

