import { Router } from "express";
import { rateLimit } from "express-rate-limit";
import { credentials } from "../middleware/validate.js";
import { authenticate } from "../middleware/authMiddleware.js";
import { ok, fail } from "../middleware/errorMiddleware.js";
import { register, login } from "../controllers/authController.js";
const router = Router();
const limit = rateLimit({
  windowMs: 900000,
  limit: 30,
  standardHeaders: true,
  legacyHeaders: false,
  handler: (_req, res) => fail(res, 429, "Too many attempts. Try again later."),
});
router.post("/register", limit, credentials(true), register);
router.post("/login", limit, credentials(false), login);
router.get("/me", authenticate, (req, res) => ok(res, req.user));
export default router;
