import { Router } from "express";
import healthRoute from "./health.route.js";
import authRoute from "./auth.route.js";

const router = Router();

router.use(healthRoute);
router.use("/auth", authRoute);

export default router;
