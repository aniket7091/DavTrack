import { Router } from "express";
import { filters, issueBody, validId } from "../middleware/validate.js";
import { ok } from "../middleware/errorMiddleware.js";
import {
  loadIssue,
  create,
  list,
  update,
  remove,
} from "../controllers/issueController.js";
const router = Router();
router.route("/").get(filters, list).post(issueBody(), create);
router
  .route("/:id")
  .all(validId, loadIssue)
  .get((req, res) => ok(res, req.issue))
  .patch(issueBody(true), update)
  .delete(remove);
export default router;
