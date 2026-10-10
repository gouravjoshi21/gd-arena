import { Router } from "express";
import healthRoute from "./health.route.js";
import authRoute from "./auth.route.js";
import livekitRoute from "./livekit.route.js";

const router = Router();

router.use(healthRoute);
router.use("/auth", authRoute);
router.use("/livekit", livekitRoute);

export default router;
