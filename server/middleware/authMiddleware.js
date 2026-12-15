import jwt from "jsonwebtoken";
import User from "../models/User.js";
import { fail } from "./errorMiddleware.js";

export async function authenticate(req, res, next) {
  const token = req.get("authorization")?.match(/^Bearer (\S+)$/i)?.[1];
  let id;
  try {
    id = jwt.verify(token, process.env.JWT_SECRET, {
      algorithms: ["HS256"],
    }).sub;
  } catch {
    return fail(res, 401, "Invalid or expired session");
  }
  if (/^[a-f0-9]{24}$/i.test(id)) req.user = await User.findById(id);
  if (!req.user) return fail(res, 401, "Invalid session");
  next();
}
