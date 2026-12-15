import express from "express";
import cors from "cors";
import helmet from "helmet";
import auth from "./routes/authRoutes.js";
import issues from "./routes/issueRoutes.js";
import { stats } from "./controllers/issueController.js";
import { authenticate } from "./middleware/authMiddleware.js";
import { ok, fail, handleError } from "./middleware/errorMiddleware.js";

export function createApp() {
  const app = express();
  app.use(helmet());
  app.use((req, res, next) => {
    res.set("Cache-Control", "no-store");
    if (req.headers.origin && req.headers.origin !== process.env.CLIENT_URL)
      return fail(res, 403, "Origin not allowed");
    next();
  });
  app.use(cors({ origin: process.env.CLIENT_URL || false }));
  app.use(express.json({ limit: "40kb" }));
  app.get("/api/health", (_req, res) =>
    ok(res, null, "DevTrack Backend is running"),
  );
  app.use("/api/auth", auth);
  app.use("/api/issues", authenticate, issues);
  app.get("/api/stats", authenticate, stats);
  app.use((_req, res) => fail(res, 404, "Route not found"));
  app.use(handleError);
  return app;
}
