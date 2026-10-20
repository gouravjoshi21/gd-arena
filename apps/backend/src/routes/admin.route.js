import { Router } from "express";
import { authenticate, requireAdmin } from "../middlewares/auth.middleware.js";
import {
  getOverviewHandler,
  getAllUsersHandler,
  getUserDetailsHandler,
  updateUserRoleHandler,
  getAllRoomsHandler,
  getRoomDetailsHandler,
  reviewRoomApprovalHandler,
  getActiveRoomsHandler,
  getCompletedRoomsHandler,
  getRoomTranscriptsHandler,
  streamTranscriptsHandler,
  deleteUserHandler,
  deleteRoomHandler,
} from "../controllers/admin.controller.js";

const router = Router();

// All admin routes require a valid JWT and ADMIN role
router.use(authenticate, requireAdmin);

// Dashboard overview metrics
router.get("/overview", getOverviewHandler);

// Users management
router.get("/users", getAllUsersHandler);
router.get("/users/:id", getUserDetailsHandler);
router.patch("/users/:id/role", updateUserRoleHandler);
router.delete("/users/:id", deleteUserHandler);

// Rooms management
router.get("/rooms", getAllRoomsHandler);
router.get("/rooms/active", getActiveRoomsHandler);
router.get("/rooms/completed", getCompletedRoomsHandler);
router.get("/rooms/:codeOrId/details", getRoomDetailsHandler);
router.patch("/rooms/:code/approval", reviewRoomApprovalHandler);
router.delete("/rooms/:codeOrId", deleteRoomHandler);

// Transcripts & monitoring
// stream MUST be registered before the :code/transcripts route so Express
// does not match 'stream' as a :code parameter
router.get("/rooms/:code/transcripts/stream", streamTranscriptsHandler);
router.get("/rooms/:code/transcripts", getRoomTranscriptsHandler);

export default router;
