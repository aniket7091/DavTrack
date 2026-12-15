import { Router } from "express";
import { rateLimit } from "express-rate-limit";
import { filters, issueBody, validId } from "../middleware/validate.js";
import { ok, fail } from "../middleware/errorMiddleware.js";
import {
  loadIssue,
  create,
  list,
  update,
  remove,
} from "../controllers/issueController.js";

const router = Router();

const writeLimiter = rateLimit({
  windowMs: 900000,
  limit: 60,
  standardHeaders: true,
  legacyHeaders: false,
  handler: (_req, res) => fail(res, 429, "Too many requests. Try again later."),
});

router.route("/").get(filters, list).post(writeLimiter, issueBody(), create);
router
  .route("/:id")
  .all(validId, loadIssue)
  .get((req, res) => ok(res, req.issue))
  .patch(writeLimiter, issueBody(true), update)
  .delete(writeLimiter, remove);

export default router;
