import { Router } from "express";
import {
  getLiveKitToken,
  getLiveKitStatus,
} from "../controllers/livekit.controller.js";

const router = Router();

// Public routes for testing standalone LiveKit connection
router.get("/token", getLiveKitToken);
router.post("/token", getLiveKitToken);
router.get("/status", getLiveKitStatus);

export default router;
