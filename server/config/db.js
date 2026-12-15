import mongoose from "mongoose";
import User from "../models/User.js";
import Issue from "../models/Issue.js";

export async function connectDB(uri) {
  if (!uri) throw new Error("Missing MongoDB URI");
  await mongoose.connect(uri, { serverSelectionTimeoutMS: 8000 });
  await Promise.all([User.init(), Issue.init()]);
}
