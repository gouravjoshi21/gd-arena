import { Router } from "express";
import {
    createRoomHandler,
    getRoomHandler,
    startRoomHandler,
    joinRoomHandler,
    getActiveParticipantsHandler,
    getWaitingParticipantsHandler,
    reviewParticipantHandler,
    addRoomTranscriptHandler,
    getRoomTranscriptsHandler,
    endRoomHandler,
    getRoomResultsHandler,
} from "../controllers/room.controller.js";
import { authenticate } from "../middlewares/auth.middleware.js";

const router = Router();

// All room routes require authentication.
router.use(authenticate);

router.post("/", createRoomHandler);
router.get("/:code", getRoomHandler);
router.post("/:code/start", startRoomHandler);
router.post("/:code/end", endRoomHandler);
router.get("/:code/results", getRoomResultsHandler);
router.post("/join", joinRoomHandler);
router.get("/:code/participants/active", getActiveParticipantsHandler);
router.get("/:code/participants/waiting", getWaitingParticipantsHandler);
router.patch("/:code/participants/:participantId", reviewParticipantHandler);
router.get("/:code/transcripts", getRoomTranscriptsHandler);
router.post("/:code/transcripts", addRoomTranscriptHandler);

export default router;
