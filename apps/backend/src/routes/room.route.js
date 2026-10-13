import { Router } from "express";
import {
    createRoomHandler,
    getRoomHandler,
    startRoomHandler,
    joinRoomHandler,
    getActiveParticipantsHandler,
    getWaitingParticipantsHandler,
    reviewParticipantHandler,
} from "../controllers/room.controller.js";
import { authenticate } from "../middlewares/auth.middleware.js";

const router = Router();

// All room routes require authentication.
router.use(authenticate);

router.post("/", createRoomHandler);
router.get("/:code", getRoomHandler);
router.post("/:code/start", startRoomHandler);
router.post("/join", joinRoomHandler);
router.get("/:code/participants/active", getActiveParticipantsHandler);
router.get("/:code/participants/waiting", getWaitingParticipantsHandler);
router.patch("/:code/participants/:participantId", reviewParticipantHandler);

export default router;
