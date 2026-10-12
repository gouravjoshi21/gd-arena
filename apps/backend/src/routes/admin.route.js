import { Router } from "express";
import { authenticate, requireAdmin } from "../middlewares/auth.middleware.js";
import {
  getActiveRoomsHandler,
  getCompletedRoomsHandler,
  getRoomTranscriptsHandler,
  streamTranscriptsHandler,
} from "../controllers/admin.controller.js";

const router = Router();

// All admin routes require a valid JWT and ADMIN role
router.use(authenticate, requireAdmin);

router.get("/rooms/active", getActiveRoomsHandler);
router.get("/rooms/completed", getCompletedRoomsHandler);
// stream MUST be registered before the :code/transcripts route so Express
// does not match 'stream' as a :code parameter
router.get("/rooms/:code/transcripts/stream", streamTranscriptsHandler);
router.get("/rooms/:code/transcripts", getRoomTranscriptsHandler);

export default router;
