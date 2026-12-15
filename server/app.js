import express from "express";
import cors from "cors";
import helmet from "helmet";
import { rateLimit } from "express-rate-limit";
import auth from "./routes/authRoutes.js";
import issues from "./routes/issueRoutes.js";
import { stats } from "./controllers/issueController.js";
import { authenticate } from "./middleware/authMiddleware.js";
import { ok, fail, handleError } from "./middleware/errorMiddleware.js";

function validateClientUrl(raw) {
  if (!raw) throw new Error("Missing CLIENT_URL");
  let url;
  try {
    url = new URL(raw);
  } catch {
    throw new Error("Invalid CLIENT_URL");
  }
  if (
    !["http:", "https:"].includes(url.protocol) ||
    url.username ||
    url.password ||
    url.pathname !== "/" ||
    url.search ||
    url.hash
  ) {
    throw new Error(
      "CLIENT_URL must be an origin without path, query or fragment",
    );
  }
  return url.origin;
}

const apiLimiter = rateLimit({
  windowMs: 900000,
  limit: 200,
  standardHeaders: true,
  legacyHeaders: false,
  handler: (_req, res) => fail(res, 429, "Too many requests. Try again later."),
});

export function createApp() {
  const clientUrl = validateClientUrl(process.env.CLIENT_URL);
  const app = express();
  app.use(helmet());
  app.use((req, res, next) => {
    res.set("Cache-Control", "no-store");

    // Reject mismatched Origin on any request that carries one.
    if (req.headers.origin && req.headers.origin !== clientUrl)
      return fail(res, 403, "Origin not allowed");

    next();
  });
  app.use(cors({ origin: clientUrl }));
  app.use(express.json({ limit: "40kb" }));
  app.get("/api/health", (_req, res) =>
    ok(res, null, "DevTrack Backend is running"),
  );
  app.use("/api/auth", auth);
  app.use("/api/issues", apiLimiter, authenticate, issues);
  app.get("/api/stats", apiLimiter, authenticate, stats);
  app.use((_req, res) => fail(res, 404, "Route not found"));
  app.use(handleError);
  return app;
}
