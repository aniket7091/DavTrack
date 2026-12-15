import "dotenv/config";
import mongoose from "mongoose";
import jwt from "jsonwebtoken";
import { connectDB } from "./config/db.js";
import { createApp } from "./app.js";

const {
  PORT = 5001,
  MONGO_URI,
  JWT_SECRET,
  JWT_EXPIRES_IN = "1d",
} = process.env;
try {
  if (
    !MONGO_URI ||
    !process.env.CLIENT_URL ||
    !JWT_SECRET ||
    JWT_SECRET.length < 32
  )
    throw new Error();
  const probe = jwt.sign({}, JWT_SECRET, { expiresIn: JWT_EXPIRES_IN });
  jwt.verify(probe, JWT_SECRET);
  await connectDB(MONGO_URI);
  const server = createApp().listen(Number(PORT), (err) => {
    if (err) {
      console.error(
        err.code === "EADDRINUSE"
          ? `Port ${PORT} is already in use. Stop the other server before restarting DevTrack.`
          : `Cannot listen on port ${PORT} (${err.code}).`,
      );
      process.exitCode = 1;
      mongoose.disconnect();
      return;
    }
    console.log("DevTrack listening on port", PORT);
  });
  const shutdown = () => server.close(() => mongoose.disconnect());
  process.once("SIGINT", shutdown);
  process.once("SIGTERM", shutdown);
} catch {
  console.error(
    "Startup failed. Check MongoDB connectivity, CLIENT_URL, JWT_SECRET (32+ characters) and JWT_EXPIRES_IN.",
  );
  await mongoose.disconnect();
  process.exitCode = 1;
}
