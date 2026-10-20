import { Router } from "express";
import {
  register,
  login,
  refresh,
  logout,
  forgotPasswordHandler,
  resetPasswordHandler,
  me,
  profileHandler,
  userProfileHandler,
} from "../controllers/auth.controller.js";
import { authenticate } from "../middlewares/auth.middleware.js";

const router = Router();

router.post("/register", register);
router.post("/login", login);
router.post("/refresh", refresh);
router.post("/logout", logout);
router.post("/forgot-password", forgotPasswordHandler);
router.post("/reset-password", resetPasswordHandler);

// Protected
router.get("/me", authenticate, me);
router.get("/profile", authenticate, profileHandler);
router.get("/profile/:id", authenticate, userProfileHandler);

export default router;
