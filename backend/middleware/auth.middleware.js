import jwt from "jsonwebtoken";
import User from "../models/User.js";
import { error } from "../utils/helpers.js";

export async function authMiddleware(req, res, next) {
  try {
    const token = req.cookies?.token;
    if (!token) {
      return error(res, "Authentication required", 401);
    }

    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    const user = await User.findById(decoded.id).select("-passwordHash");

    if (!user || !user.isActive) {
      return error(res, "Invalid or inactive user", 401);
    }

    req.user = user;
    next();
  } catch (err) {
    return error(res, "Invalid or expired token", 401, err);
  }
}

export function optionalAuth(req, res, next) {
  const token = req.cookies?.token;
  if (!token) return next();

  jwt.verify(token, process.env.JWT_SECRET, async (err, decoded) => {
    if (err) return next();
    try {
      const user = await User.findById(decoded.id).select("-passwordHash");
      if (user?.isActive) req.user = user;
    } catch {
      // ignore
    }
    next();
  });
}
