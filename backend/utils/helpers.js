export function success(res, data = null, message = "Success", status = 200) {
  return res.status(status).json({ success: true, data, message });
}

export function error(res, message = "Error", status = 500, err = null) {
  return res.status(status).json({
    success: false,
    message,
    error: err?.message || err || message,
  });
}

export function getClientIp(req) {
  return (
    req.headers["x-forwarded-for"]?.split(",")[0]?.trim() ||
    req.socket?.remoteAddress ||
    ""
  );
}

export function addMonths(date, months) {
  const d = new Date(date);
  const currentMonth = d.getMonth();
  const expectedMonth = currentMonth + months;
  d.setMonth(expectedMonth);

  // Clamp date to prevent rollover (e.g., Jan 31 + 1 month = Feb 28/29, not Mar 2/3)
  if (d.getMonth() !== (expectedMonth % 12 + (expectedMonth < 0 ? 12 : 0)) % 12) {
    d.setDate(0); 
  }
  return d;
}

export function addDays(date, days) {
  const d = new Date(date);
  d.setDate(d.getDate() + days);
  return d;
}

export function startOfDay(date = new Date()) {
  const d = new Date(date);
  d.setHours(0, 0, 0, 0);
  return d;
}

export function endOfDay(date = new Date()) {
  const d = new Date(date);
  d.setHours(23, 59, 59, 999);
  return d;
}

export function parseDateOnly(value) {
  if (!value) return null;
  const d = new Date(`${value}T00:00:00.000Z`);
  return Number.isNaN(d.getTime()) ? null : d;
}

export function parseMonth(value) {
  if (!value) return null;
  const [year, month] = value.split("-").map(Number);
  if (!year || !month) return null;
  return { year, month: month - 1 };
}

export async function writeAudit({
  userId,
  action,
  module,
  details,
  ipAddress,
}) {
  const AuditLog = (await import("../models/AuditLog.js")).default;
  await AuditLog.create({
    user: userId,
    action,
    module,
    details,
    ipAddress,
  });
}

export async function refreshCustomerStatus(customerId) {
  const Account = (await import("../models/Account.js")).default;
  const Customer = (await import("../models/Customer.js")).default;

  const accounts = await Account.find({ customer: customerId });
  const customer = await Customer.findById(customerId);
  if (!customer) return;

  if (accounts.some((a) => a.status === "defaulted")) {
    customer.status = "defaulter";
  } else if (accounts.length > 0 && accounts.every((a) => a.status === "completed" || a.status === "cancelled")) {
    customer.status = "completed";
  } else if (accounts.some((a) => a.status === "active")) {
    customer.status = "active";
  } else {
    customer.status = "active";
  }

  await customer.save();
}