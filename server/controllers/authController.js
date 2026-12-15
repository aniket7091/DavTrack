import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import User from "../models/User.js";
import { ok, fail } from "../middleware/errorMiddleware.js";

function session(res, user, status) {
  const token = jwt.sign({}, process.env.JWT_SECRET, {
    subject: user.id,
    expiresIn: process.env.JWT_EXPIRES_IN || "1d",
  });
  return ok(
    res,
    { token, user },
    status === 201 ? "Account created" : "Signed in",
    status,
  );
}
export async function register(req, res) {
  const user = await User.create(req.input);
  return session(res, user, 201);
}
export async function login(req, res) {
  const { email, password } = req.input;
  const user = await User.findOne({ email }).select("+password");
  if (!user || !(await bcrypt.compare(password, user.password)))
    return fail(res, 401, "Incorrect email or password");
  return session(res, user, 200);
}
