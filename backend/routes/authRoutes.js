import { Router } from "express";
import rateLimit from "express-rate-limit";
import * as auth from "../controllers/authController.js";
import { requireAuth } from "../middleware/auth.js";
const router = Router();
const limit = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 30,
  skipSuccessfulRequests: true,
  standardHeaders: "draft-8",
  legacyHeaders: false,
  message: {
    message: "Too many sign-in attempts. Please try again in 15 minutes.",
  },
});
router.get("/me", auth.me);
router.post("/signup", limit, auth.signup);
router.post("/login", limit, auth.login);
router.post("/logout", auth.logout);
router.patch("/password", requireAuth, limit, auth.changePassword);
export default router;
