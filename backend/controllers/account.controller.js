import Account from "../models/Account.js";
import Customer from "../models/Customer.js";
import InstallmentPlan from "../models/InstallmentPlan.js";
import Payment from "../models/Payment.js";
import Receipt from "../models/Receipt.js";
import {
  success,
  error,
  getClientIp,
  writeAudit,
  addDays,
  addMonths,
  refreshCustomerStatus
} from "../utils/helpers.js";

function computeNextDueDate(fromDate, frequency) {
  const base = fromDate ? new Date(fromDate) : new Date();
  switch (frequency) {
    case "weekly":
      return addDays(base, 7);
    case "biweekly":
      return addDays(base, 14);
    case "monthly":
    default:
      return addMonths(base, 1);
  }
}

export async function listAccounts(req, res) {
  try {
    const { status, customerId, page = 1, limit = 10, search = "" } = req.query;
    const query = {};

    if (status) query.status = status;
    if (customerId) query.customer = customerId;

    if (search) {
      const customers = await Customer.find({
        isDeleted: false,
        $or: [
          { fullName: { $regex: search, $options: "i" } },
          { cnic: { $regex: search, $options: "i" } },
          { customerId: { $regex: search, $options: "i" } },
        ],
      }).select("_id");
      query.$or = [
        { accountNumber: { $regex: search, $options: "i" } },
        { customer: { $in: customers.map((c) => c._id) } },
      ];
    }

    const pageNum = Math.max(1, parseInt(page) || 1);
    const limitNum = Math.max(1, parseInt(limit) || 10);
    const skip = (pageNum - 1) * limitNum;

    const [accounts, total] = await Promise.all([
      Account.find(query)
        .populate("customer", "fullName customerId cnic phone status")
        .populate("guarantor", "fullName phone cnic")
        .populate("plan", "itemName planId frequency monthlyAmount")
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limitNum),
      Account.countDocuments(query),
    ]);

    return success(res, {
      accounts,
      pagination: {
        page: pageNum,
        limit: limitNum,
        total,
        pages: Math.ceil(total / limitNum) || 1,
      },
    });
  } catch (err) {
    return error(res, "Failed to fetch accounts", 500, err);
  }
}

export async function getAccount(req, res) {
  try {
    const account = await Account.findById(req.params.id)
      .populate("customer")
      .populate("guarantor")
      .populate("plan")
      .populate("createdBy", "name username");

    if (!account) return error(res, "Account not found", 404);
    return success(res, account);
  } catch (err) {
    return error(res, "Failed to fetch account", 500, err);
  }
}

export async function getAccountPayments(req, res) {
  try {
    const payments = await Payment.find({ account: req.params.id })
      .populate("collectedBy", "name username")
      .sort({ paymentDate: -1 });
    return success(res, payments);
  } catch (err) {
    return error(res, "Failed to fetch account payments", 500, err);
  }
}

export async function createAccount(req, res) {
  try {
    const {
      customer,
      guarantor,
      plan,
      productName,
      serialNumber,
      saleDate,
      downPayment,
    } = req.body;

    const customerDoc = await Customer.findOne({ _id: customer, isDeleted: false });
    if (!customerDoc) return error(res, "Customer not found", 404);

    const planDoc = await InstallmentPlan.findById(plan);
    if (!planDoc || !planDoc.isActive) {
      return error(res, "Plan not found or inactive", 404);
    }

    const dp = Number(downPayment ?? planDoc.downPayment ?? 0);
    const totalAmount = Number(planDoc.installmentPrice);
    const installmentAmount = Number(planDoc.monthlyAmount);
    const totalInstallments = Number(planDoc.durationMonths);
    const remainingBalance = totalAmount - dp;

    const account = await Account.create({
      customer,
      guarantor: guarantor || undefined,
      plan,
      productName: productName || planDoc.itemName,
      serialNumber: serialNumber || "",
      saleDate: saleDate ? new Date(saleDate) : new Date(),
      totalAmount,
      downPayment: dp,
      installmentAmount,
      totalInstallments,
      paidInstallments: 0,
      totalPaid: dp,
      remainingBalance,
      status: "active",
      nextDueDate: computeNextDueDate(
        saleDate ? new Date(saleDate) : new Date(),
        planDoc.frequency
      ),
      createdBy: req.user._id,
    });

    if (customerDoc.status !== "defaulter") {
      customerDoc.status = "active";
      await customerDoc.save();
    }

    // Automatically record downpayment as a payment so reports map correctly
    if (dp > 0) {
      const payment = await Payment.create({
        account: account._id,
        customer: account.customer,
        amount: dp,
        paymentDate: saleDate ? new Date(saleDate) : new Date(),
        collectedBy: req.user._id,
        notes: "Initial Downpayment",
        balanceBefore: totalAmount,
        balanceAfter: remainingBalance,
        installmentNumber: 0,
      });

      await Receipt.create({
        payment: payment._id,
        account: account._id,
        customer: account.customer,
        productName: account.productName,
        paymentAmount: dp,
        previousBalance: totalAmount,
        currentBalance: remainingBalance,
        totalPaid: dp,
        remainingBalance: remainingBalance,
        employeeName: req.user.name,
      });
    }

    const populated = await Account.findById(account._id)
      .populate("customer")
      .populate("guarantor")
      .populate("plan");

    await writeAudit({
      userId: req.user._id,
      action: "CREATE",
      module: "Accounts",
      details: `Created account ${account.accountNumber}`,
      ipAddress: getClientIp(req),
    });

    return success(res, populated, "Account created", 201);
  } catch (err) {
    return error(res, "Failed to create account", 500, err);
  }
}

export async function cancelAccount(req, res) {
  try {
    const account = await Account.findById(req.params.id);
    if (!account) return error(res, "Account not found", 404);

    account.status = "cancelled";
    await account.save();
    await refreshCustomerStatus(account.customer);

    await writeAudit({
      userId: req.user._id,
      action: "UPDATE",
      module: "Accounts",
      details: `Cancelled account ${account.accountNumber}`,
      ipAddress: getClientIp(req),
    });

    return success(res, account, "Account cancelled");
  } catch (err) {
    return error(res, "Failed to cancel account", 500, err);
  }
}

export async function findAccountForPayment(req, res) {
  try {
    const { q = "" } = req.query;
    if (!q.trim()) return error(res, "Search query required", 400);

    let account = await Account.findOne({ accountNumber: q })
      .populate("customer")
      .populate("plan");

    if (!account) {
      const customers = await Customer.find({
        isDeleted: false,
        $or: [
          { fullName: { $regex: q, $options: "i" } },
          { cnic: q },
          { phone: q },
        ],
      }).select("_id");

      account = await Account.findOne({
        customer: { $in: customers.map((c) => c._id) },
        status: "active",
      })
        .populate("customer")
        .populate("plan")
        .sort({ createdAt: -1 });
    }

    if (!account) return error(res, "Active account not found", 404);
    return success(res, account);
  } catch (err) {
    return error(res, "Account search failed", 500, err);
  }
}