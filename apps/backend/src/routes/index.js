import { Router } from "express";
import healthRoute from "./health.route.js";
import authRoute from "./auth.route.js";
import livekitRoute from "./livekit.route.js";
import roomRoute from "./room.route.js";
import adminRoute from "./admin.route.js";

const router = Router();

router.use(healthRoute);
router.use("/auth", authRoute);
router.use("/livekit", livekitRoute);
router.use("/rooms", roomRoute);
router.use("/admin", adminRoute);

export default router;
