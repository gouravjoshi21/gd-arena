import { asyncHandler } from "../utils/async-handler.js";
import { ApiResponse } from "../utils/api-response.js";
import { ApiError } from "../utils/api-error.js";
import {
  getAdminOverview,
  getAllUsers,
  getUserDetails,
  updateUserRole,
  getAllRooms,
  getRoomDetails,
  reviewRoomApproval,
  getActiveRooms,
  getCompletedRooms,
  getRoomTranscripts,
  getRoomByCode,
  getNewTranscripts,
  deleteUser,
  deleteRoom,
} from "../services/admin.service.js";
import { reviewRoomSchema, updateUserRoleSchema } from "../schemas/admin.schema.js";

function validate(schema, body) {
  const result = schema.safeParse(body);
  if (!result.success) {
    throw ApiError.badRequest("Invalid request data", result.error.flatten().fieldErrors);
  }
  return result.data;
}

export const getOverviewHandler = asyncHandler(async (req, res) => {
  const overview = await getAdminOverview();
  return ApiResponse.success(res, { data: overview });
});

export const getAllUsersHandler = asyncHandler(async (req, res) => {
  const { search, role, page, limit } = req.query;
  const result = await getAllUsers({
    search: search ? String(search) : undefined,
    role: role ? String(role) : undefined,
    page: page ? parseInt(page, 10) : 1,
    limit: limit ? parseInt(limit, 10) : 50,
  });
  return ApiResponse.success(res, { data: result });
});

export const getUserDetailsHandler = asyncHandler(async (req, res) => {
  const userId = parseInt(req.params.id, 10);
  if (isNaN(userId)) {
    throw ApiError.badRequest("Invalid user ID.");
  }
  const user = await getUserDetails(userId);
  return ApiResponse.success(res, { data: { user } });
});

export const updateUserRoleHandler = asyncHandler(async (req, res) => {
  const userId = parseInt(req.params.id, 10);
  if (isNaN(userId)) {
    throw ApiError.badRequest("Invalid user ID.");
  }
  const { role } = validate(updateUserRoleSchema, req.body);
  const user = await updateUserRole(userId, role);
  return ApiResponse.success(res, {
    data: { user },
    message: `User role updated successfully to ${role || "USER"}.`,
  });
});

export const getAllRoomsHandler = asyncHandler(async (req, res) => {
  const { search, status, approvalStatus, page, limit } = req.query;
  const result = await getAllRooms({
    search: search ? String(search) : undefined,
    status: status ? String(status) : undefined,
    approvalStatus: approvalStatus ? String(approvalStatus) : undefined,
    page: page ? parseInt(page, 10) : 1,
    limit: limit ? parseInt(limit, 10) : 50,
  });
  return ApiResponse.success(res, { data: result });
});

export const getRoomDetailsHandler = asyncHandler(async (req, res) => {
  const room = await getRoomDetails(req.params.codeOrId);
  return ApiResponse.success(res, { data: { room } });
});

export const reviewRoomApprovalHandler = asyncHandler(async (req, res) => {
  const { code } = req.params;
  const input = validate(reviewRoomSchema, req.body);
  const room = await reviewRoomApproval(code, input, req.user.id);

  return ApiResponse.success(res, {
    data: { room },
    message: input.action === "APPROVE" ? "Room approved successfully." : "Room rejected.",
  });
});

export const getActiveRoomsHandler = asyncHandler(async (req, res) => {
  const rooms = await getActiveRooms();
  return ApiResponse.success(res, { data: { rooms } });
});

export const getCompletedRoomsHandler = asyncHandler(async (req, res) => {
  const rooms = await getCompletedRooms();
  return ApiResponse.success(res, { data: { rooms } });
});

export const getRoomTranscriptsHandler = asyncHandler(async (req, res) => {
  const transcripts = await getRoomTranscripts(req.params.code);
  if (transcripts === null) {
    throw ApiError.notFound("Room not found.");
  }
  return ApiResponse.success(res, { data: { transcripts } });
});

// SSE handler — do NOT wrap with asyncHandler; errors are handled inline
export async function streamTranscriptsHandler(req, res) {
  const { code } = req.params;

  try {
    const room = await getRoomByCode(code);
    if (!room) {
      res.status(404).json({ success: false, message: "Room not found." });
      return;
    }

    res.setHeader("Content-Type", "text/event-stream");
    res.setHeader("Cache-Control", "no-cache");
    res.setHeader("Connection", "keep-alive");
    res.setHeader("X-Accel-Buffering", "no");
    res.flushHeaders();

    // Send a snapshot of all existing transcripts immediately
    const snapshot = await getRoomTranscripts(code);
    res.write(
      `event: snapshot\ndata: ${JSON.stringify({ transcripts: snapshot || [] })}\n\n`
    );

    let lastSequence =
      snapshot && snapshot.length > 0
        ? snapshot[snapshot.length - 1].sequence
        : 0;

    // If the room is already not ACTIVE, close immediately — no poll needed
    if (room.status !== "ACTIVE") {
      res.write(
        `event: done\ndata: ${JSON.stringify({ message: "GD has ended." })}\n\n`
      );
      res.end();
      return;
    }

    const interval = setInterval(async () => {
      try {
        // Re-check room status on every poll cycle
        const currentRoom = await getRoomByCode(code);
        if (!currentRoom || currentRoom.status !== "ACTIVE") {
          res.write(
            `event: done\ndata: ${JSON.stringify({ message: "GD has ended." })}\n\n`
          );
          clearInterval(interval);
          res.end();
          return;
        }

        // Push any new transcripts since last poll
        const newTranscripts = await getNewTranscripts(currentRoom.id, lastSequence);
        if (newTranscripts.length > 0) {
          lastSequence = newTranscripts[newTranscripts.length - 1].sequence;
          res.write(
            `event: transcript\ndata: ${JSON.stringify({ transcripts: newTranscripts })}\n\n`
          );
        }
      } catch (err) {
        console.error("[SSE poll error]", err);
      }
    }, 3000);

    // Clean up interval when the client disconnects
    req.on("close", () => {
      clearInterval(interval);
    });
  } catch (err) {
    console.error("[SSE setup error]", err);
    if (!res.headersSent) {
      res.status(500).json({ success: false, message: "Internal server error." });
    } else {
      res.end();
    }
  }
}

export const deleteUserHandler = asyncHandler(async (req, res) => {
  const userId = parseInt(req.params.id, 10);
  if (isNaN(userId)) {
    throw ApiError.badRequest("Invalid user ID.");
  }
  await deleteUser(userId, req.user.id);
  return ApiResponse.success(res, {
    message: "Member deleted successfully.",
  });
});

export const deleteRoomHandler = asyncHandler(async (req, res) => {
  const { codeOrId } = req.params;
  await deleteRoom(codeOrId);
  return ApiResponse.success(res, {
    message: "Room deleted successfully.",
  });
});

