import { Router } from "express";
import { rateLimit } from "express-rate-limit";
import { credentials } from "../middleware/validate.js";
import { authenticate } from "../middleware/authMiddleware.js";
import { ok, fail } from "../middleware/errorMiddleware.js";
import { register, login } from "../controllers/authController.js";

const router = Router();

function makeLimiter(limit) {
  return rateLimit({
    windowMs: 900000,
    limit,
    standardHeaders: true,
    legacyHeaders: false,
    handler: (_req, res) =>
      fail(res, 429, "Too many attempts. Try again later."),
  });
}

const authLimiter = makeLimiter(30);
const sessionLimiter = makeLimiter(100);

router.post("/register", authLimiter, credentials(true), register);
router.post("/login", authLimiter, credentials(false), login);
router.get("/me", sessionLimiter, authenticate, (req, res) =>
  ok(res, req.user),
);

export default router;
