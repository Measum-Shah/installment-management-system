import Customer from "../models/Customer.js";
import Account from "../models/Account.js";
import Payment from "../models/Payment.js";
import AuditLog from "../models/AuditLog.js";
import User from "../models/User.js";
import {
  success,
  error,
  startOfDay,
  endOfDay,
  parseDateOnly,
  parseMonth,
} from "../utils/helpers.js";
import { generateMonthlyReportPdf } from "../utils/pdf.js";
import { generateDailyReportExcel } from "../utils/excel.js";

export async function getDashboardStats(req, res) {
  try {
    const [totalCustomers, activeAccounts, outstandingAgg, defaulters] =
      await Promise.all([
        Customer.countDocuments({ isDeleted: false }),
        Account.countDocuments({ status: "active" }),
        Account.aggregate([
          { $match: { status: { $in: ["active", "defaulted"] } } },
          { $group: { _id: null, total: { $sum: "$remainingBalance" } } },
        ]),
        Account.countDocuments({ status: "defaulted" }),
      ]);

    const today = new Date();
    const last7Days = [];
    for (let i = 6; i >= 0; i -= 1) {
      const d = new Date(today);
      d.setDate(d.getDate() - i);
      last7Days.push(d);
    }

    const dailyCollections = await Promise.all(
      last7Days.map(async (day) => {
        const payments = await Payment.aggregate([
          {
            $match: {
              paymentDate: {
                $gte: startOfDay(day),
                $lte: endOfDay(day),
              },
            },
          },
          { $group: { _id: null, total: { $sum: "$amount" } } },
        ]);
        return {
          date: day.toISOString().slice(0, 10),
          amount: payments[0]?.total || 0,
        };
      })
    );

    const statusBreakdown = await Account.aggregate([
      { $group: { _id: "$status", count: { $sum: 1 } } },
    ]);

    const recentActivity = await AuditLog.find()
      .populate("user", "name username role")
      .sort({ timestamp: -1 })
      .limit(10);

    return success(res, {
      stats: {
        totalCustomers,
        activeAccounts,
        outstandingBalance: outstandingAgg[0]?.total || 0,
        defaulters,
      },
      dailyCollections,
      statusBreakdown: statusBreakdown.map((s) => ({
        status: s._id,
        count: s.count,
      })),
      recentActivity,
    });
  } catch (err) {
    return error(res, "Failed to fetch dashboard stats", 500, err);
  }
}

export async function getDailyReport(req, res) {
  try {
    const date = parseDateOnly(req.query.date) || startOfDay(new Date());
    const payments = await Payment.find({
      paymentDate: { $gte: startOfDay(date), $lte: endOfDay(date) },
    })
      .populate("customer", "fullName customerId")
      .populate("account", "accountNumber productName")
      .populate("collectedBy", "name username")
      .sort({ paymentDate: -1 });

    const totalCollected = payments.reduce((sum, p) => sum + p.amount, 0);

    return success(res, {
      date: date.toISOString().slice(0, 10),
      summary: {
        totalPayments: payments.length,
        totalCollected,
      },
      payments,
    });
  } catch (err) {
    return error(res, "Failed to fetch daily report", 500, err);
  }
}

export async function getMonthlyReport(req, res) {
  try {
    const parsed = parseMonth(req.query.month);
    const now = new Date();
    const year = parsed?.year ?? now.getFullYear();
    const month = parsed?.month ?? now.getMonth();

    const start = new Date(Date.UTC(year, month, 1));
    const end = new Date(Date.UTC(year, month + 1, 0, 23, 59, 59, 999));

    const payments = await Payment.find({
      paymentDate: { $gte: start, $lte: end },
    })
      .populate("customer", "fullName customerId")
      .populate("account", "accountNumber productName")
      .sort({ paymentDate: -1 });

    const totalRevenue = payments.reduce((sum, p) => sum + p.amount, 0);
    const newAccounts = await Account.countDocuments({
      saleDate: { $gte: start, $lte: end },
    });

    return success(res, {
      month: `${year}-${String(month + 1).padStart(2, "0")}`,
      summary: {
        totalRevenue,
        totalPayments: payments.length,
        newAccounts,
      },
      payments,
    });
  } catch (err) {
    return error(res, "Failed to fetch monthly report", 500, err);
  }
}

export async function getDefaultersReport(req, res) {
  try {
    const today = startOfDay(new Date());
    const accounts = await Account.find({
      status: { $in: ["active", "defaulted"] },
      nextDueDate: { $lt: today },
    })
      .populate("customer", "fullName customerId cnic phone status")
      .populate("guarantor", "fullName phone cnic")
      .sort({ nextDueDate: 1 });

    const defaulters = accounts.map((account) => {
      const daysOverdue = Math.floor(
        (today - startOfDay(account.nextDueDate)) / (1000 * 60 * 60 * 24)
      );
      return {
        account,
        daysOverdue,
        outstanding: account.remainingBalance,
      };
    });

    const stats = {
      total: defaulters.length,
      days30to60: defaulters.filter((d) => d.daysOverdue >= 30 && d.daysOverdue < 60)
        .length,
      days60Plus: defaulters.filter((d) => d.daysOverdue >= 60).length,
      totalOutstanding: defaulters.reduce((sum, d) => sum + d.outstanding, 0),
    };

    return success(res, { stats, defaulters });
  } catch (err) {
    return error(res, "Failed to fetch defaulters report", 500, err);
  }
}

export async function getEmployeeReport(req, res) {
  try {
    const { userId, from, to } = req.query;
    if (!userId) return error(res, "userId is required", 400);

    const query = { collectedBy: userId };
    if (from || to) {
      query.paymentDate = {};
      if (from) query.paymentDate.$gte = startOfDay(parseDateOnly(from));
      if (to) query.paymentDate.$lte = endOfDay(parseDateOnly(to));
    }

    const payments = await Payment.find(query)
      .populate("customer", "fullName customerId")
      .populate("account", "accountNumber productName")
      .sort({ paymentDate: -1 });

    const user = await User.findById(userId).select("name username role");
    const totalCollected = payments.reduce((sum, p) => sum + p.amount, 0);

    return success(res, {
      user,
      summary: {
        totalPayments: payments.length,
        totalCollected,
      },
      payments,
    });
  } catch (err) {
    return error(res, "Failed to fetch employee report", 500, err);
  }
}

export async function exportDailyExcel(req, res) {
  try {
    const date = parseDateOnly(req.query.date) || startOfDay(new Date());
    const payments = await Payment.find({
      paymentDate: { $gte: startOfDay(date), $lte: endOfDay(date) },
    })
      .populate("customer", "fullName customerId")
      .populate("account", "accountNumber productName")
      .populate("collectedBy", "name username")
      .sort({ paymentDate: -1 });

    const buffer = await generateDailyReportExcel(payments, date);
    res.setHeader(
      "Content-Type",
      "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
    );
    res.setHeader(
      "Content-Disposition",
      `attachment; filename="daily-report-${date.toISOString().slice(0, 10)}.xlsx"`
    );
    return res.send(buffer);
  } catch (err) {
    return error(res, "Failed to export daily report", 500, err);
  }
}

export async function exportMonthlyPdf(req, res) {
  try {
    const parsed = parseMonth(req.query.month);
    const now = new Date();
    const year = parsed?.year ?? now.getFullYear();
    const month = parsed?.month ?? now.getMonth();

    const start = new Date(Date.UTC(year, month, 1));
    const end = new Date(Date.UTC(year, month + 1, 0, 23, 59, 59, 999));

    const payments = await Payment.find({
      paymentDate: { $gte: start, $lte: end },
    })
      .populate("customer", "fullName customerId")
      .populate("account", "accountNumber productName")
      .sort({ paymentDate: -1 });

    const totalRevenue = payments.reduce((sum, p) => sum + p.amount, 0);
    const pdfBuffer = await generateMonthlyReportPdf({
      month: `${year}-${String(month + 1).padStart(2, "0")}`,
      totalRevenue,
      payments,
    });

    res.setHeader("Content-Type", "application/pdf");
    res.setHeader(
      "Content-Disposition",
      `attachment; filename="monthly-report-${year}-${String(month + 1).padStart(2, "0")}.pdf"`
    );
    return res.send(pdfBuffer);
  } catch (err) {
    return error(res, "Failed to export monthly PDF", 500, err);
  }
}

export async function listAuditLogs(req, res) {
  try {
    const {
      user,
      action,
      from,
      to,
      page = 1,
      limit = 20,
    } = req.query;

    const query = {};
    if (user) query.user = user;
    if (action) query.action = action;
    if (from || to) {
      query.timestamp = {};
      if (from) query.timestamp.$gte = startOfDay(parseDateOnly(from));
      if (to) query.timestamp.$lte = endOfDay(parseDateOnly(to));
    }

    const skip = (Number(page) - 1) * Number(limit);
    const [logs, total] = await Promise.all([
      AuditLog.find(query)
        .populate("user", "name username role")
        .sort({ timestamp: -1 })
        .skip(skip)
        .limit(Number(limit)),
      AuditLog.countDocuments(query),
    ]);

    return success(res, {
      logs,
      pagination: {
        page: Number(page),
        limit: Number(limit),
        total,
        pages: Math.ceil(total / Number(limit)) || 1,
      },
    });
  } catch (err) {
    return error(res, "Failed to fetch audit logs", 500, err);
  }
}
