import bcrypt from "bcrypt";
import User from "../models/User.js";
import { success, error, getClientIp, writeAudit } from "../utils/helpers.js";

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

export async function listEmployees(req, res) {
  try {
    const employees = await User.find({ role: "employee" })
      .select("-passwordHash")
      .sort({ createdAt: -1 });
    return success(res, employees);
  } catch (err) {
    return error(res, "Failed to fetch employees", 500, err);
  }
}

export async function createEmployee(req, res) {
  try {
    const { name, phone, email, username, password, role = "employee" } =
      req.body;

    if (!name || !username || !password) {
      return error(res, "Name, username and password are required", 400);
    }

    const exists = await User.findOne({ username: username.trim() });
    if (exists) {
      return error(res, "Username already exists", 400);
    }

    const passwordHash = await bcrypt.hash(password, 12);
    const employee = await User.create({
      name,
      phone,
      email,
      username: username.trim(),
      passwordHash,
      role: role === "admin" ? "admin" : "employee",
    });

    await writeAudit({
      userId: req.user._id,
      action: "CREATE",
      module: "Employees",
      details: `Created employee ${employee.username}`,
      ipAddress: getClientIp(req),
    });

    return success(res, sanitizeUser(employee), "Employee created", 201);
  } catch (err) {
    return error(res, "Failed to create employee", 500, err);
  }
}

export async function updateEmployee(req, res) {
  try {
    const { name, phone, email, role } = req.body;
    const employee = await User.findById(req.params.id);
    if (!employee) return error(res, "Employee not found", 404);

    if (name) employee.name = name;
    if (phone !== undefined) employee.phone = phone;
    if (email !== undefined) employee.email = email;
    if (role) employee.role = role;

    await employee.save();

    await writeAudit({
      userId: req.user._id,
      action: "UPDATE",
      module: "Employees",
      details: `Updated employee ${employee.username}`,
      ipAddress: getClientIp(req),
    });

    return success(res, sanitizeUser(employee), "Employee updated");
  } catch (err) {
    return error(res, "Failed to update employee", 500, err);
  }
}

export async function disableEmployee(req, res) {
  try {
    const employee = await User.findById(req.params.id);
    if (!employee) return error(res, "Employee not found", 404);

    employee.isActive = !employee.isActive;
    await employee.save();

    await writeAudit({
      userId: req.user._id,
      action: "UPDATE",
      module: "Employees",
      details: `${employee.isActive ? "Enabled" : "Disabled"} employee ${employee.username}`,
      ipAddress: getClientIp(req),
    });

    return success(res, sanitizeUser(employee), "Employee status updated");
  } catch (err) {
    return error(res, "Failed to update employee status", 500, err);
  }
}

export async function resetEmployeePassword(req, res) {
  try {
    const { password } = req.body;
    if (!password) return error(res, "Password is required", 400);

    const employee = await User.findById(req.params.id);
    if (!employee) return error(res, "Employee not found", 404);

    employee.passwordHash = await bcrypt.hash(password, 12);
    await employee.save();

    await writeAudit({
      userId: req.user._id,
      action: "UPDATE",
      module: "Employees",
      details: `Reset password for ${employee.username}`,
      ipAddress: getClientIp(req),
    });

    return success(res, null, "Password reset successfully");
  } catch (err) {
    return error(res, "Failed to reset password", 500, err);
  }
}

export async function listUsersForReports(req, res) {
  try {
    const users = await User.find({ isActive: true })
      .select("name username role")
      .sort({ name: 1 });
    return success(res, users);
  } catch (err) {
    return error(res, "Failed to fetch users", 500, err);
  }
}
