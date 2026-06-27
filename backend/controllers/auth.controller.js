import bcrypt from "bcrypt";
import jwt from "jsonwebtoken";
import User from "../models/User.js";
import AuditLog from "../models/AuditLog.js";
import Settings from "../models/Settings.js";
import { success, error, getClientIp, writeAudit } from "../utils/helpers.js";

const COOKIE_OPTIONS = {
  httpOnly: true,
  secure: process.env.NODE_ENV === "production",
  sameSite: process.env.NODE_ENV === "production" ? "none" : "lax",
  maxAge: 8 * 60 * 60 * 1000,
};

function sanitizeUser(user) {
  return {
    _id: user._id,
    name: user.name,
    phone: user.phone,
    email: user.email,
    username: user.username,
    role: user.role,
    isActive: user.isActive,
    createdAt: user.createdAt,
  };
}

async function ensureDefaultAdmin() {
  const adminExists = await User.findOne({ role: "admin" });
  if (!adminExists) {
    const passwordHash = await bcrypt.hash(process.env.DEFAULT_ADMIN_PASSWORD || "Admin@123", 12);
    await User.create({
      name: "System Admin",
      username: "admin",
      email: "admin@ims.local",
      passwordHash,
      role: "admin",
    });
  }

  const settings = await Settings.findOne({ key: "system" });
  if (!settings) {
    await Settings.create({ key: "system" });
  }
}

export async function bootstrap(req, res) {
  try {
    await ensureDefaultAdmin();
    return success(res, null, "Bootstrap complete");
  } catch (err) {
    return error(res, "Bootstrap failed", 500, err);
  }
}

export async function login(req, res) {
  try {
    const { username, password } = req.body;
    if (!username || !password) {
      return error(res, "Username and password are required", 400);
    }

    const user = await User.findOne({ username: username.trim() });
    if (!user || !user.isActive) {
      return error(res, "Invalid credentials", 401);
    }

    const valid = await bcrypt.compare(password, user.passwordHash);
    if (!valid) {
      return error(res, "Invalid credentials", 401);
    }

    const token = jwt.sign(
      { id: user._id, role: user.role },
      process.env.JWT_SECRET,
      { expiresIn: process.env.JWT_EXPIRES_IN || "8h" }
    );

    res.cookie("token", token, COOKIE_OPTIONS);

    await writeAudit({
      userId: user._id,
      action: "LOGIN",
      module: "Auth",
      details: `User ${user.username} logged in`,
      ipAddress: getClientIp(req),
    });

    return success(res, sanitizeUser(user), "Login successful");
  } catch (err) {
    return error(res, "Login failed", 500, err);
  }
}

export async function logout(req, res) {
  try {
    if (req.user) {
      await writeAudit({
        userId: req.user._id,
        action: "LOGOUT",
        module: "Auth",
        details: `User ${req.user.username} logged out`,
        ipAddress: getClientIp(req),
      });
    }

    res.clearCookie("token", {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: process.env.NODE_ENV === "production" ? "none" : "lax",
    });

    return success(res, null, "Logged out successfully");
  } catch (err) {
    return error(res, "Logout failed", 500, err);
  }
}

export async function me(req, res) {
  try {
    return success(res, sanitizeUser(req.user));
  } catch (err) {
    return error(res, "Failed to fetch user", 500, err);
  }
}

export async function changePassword(req, res) {
  try {
    const { currentPassword, newPassword } = req.body;
    if (!currentPassword || !newPassword) {
      return error(res, "Current and new password are required", 400);
    }

    const user = await User.findById(req.user._id);
    const valid = await bcrypt.compare(currentPassword, user.passwordHash);
    if (!valid) {
      return error(res, "Current password is incorrect", 400);
    }

    user.passwordHash = await bcrypt.hash(newPassword, 12);
    await user.save();

    await writeAudit({
      userId: user._id,
      action: "UPDATE",
      module: "Auth",
      details: "Password changed",
      ipAddress: getClientIp(req),
    });

    return success(res, null, "Password updated successfully");
  } catch (err) {
    return error(res, "Failed to change password", 500, err);
  }
}

export async function getSettings(req, res) {
  try {
    let settings = await Settings.findOne({ key: "system" });
    if (!settings) {
      settings = await Settings.create({ key: "system" });
    }
    return success(res, settings);
  } catch (err) {
    return error(res, "Failed to fetch settings", 500, err);
  }
}

export async function updateSettings(req, res) {
  try {
    const settings = await Settings.findOneAndUpdate(
      { key: "system" },
      req.body,
      { new: true, upsert: true, runValidators: true }
    );

    await writeAudit({
      userId: req.user._id,
      action: "UPDATE",
      module: "Settings",
      details: "System settings updated",
      ipAddress: getClientIp(req),
    });

    return success(res, settings, "Settings updated");
  } catch (err) {
    return error(res, "Failed to update settings", 500, err);
  }
}

export async function getRecentActivity(req, res) {
  try {
    const logs = await AuditLog.find()
      .populate("user", "name username role")
      .sort({ timestamp: -1 })
      .limit(10);
    return success(res, logs);
  } catch (err) {
    return error(res, "Failed to fetch activity", 500, err);
  }
}

export { ensureDefaultAdmin };