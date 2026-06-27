import Account from "../models/Account.js";
import Payment from "../models/Payment.js";
import Receipt from "../models/Receipt.js";
import Settings from "../models/Settings.js";
import {
  success,
  error,
  getClientIp,
  writeAudit,
  addDays,
  addMonths,
  startOfDay,
  endOfDay,
  parseDateOnly,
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

export async function listPayments(req, res) {
  try {
    const { accountId, from, to, page = 1, limit = 20 } = req.query;
    const query = {};

    if (accountId) query.account = accountId;
    if (from || to) {
      query.paymentDate = {};
      if (from) query.paymentDate.$gte = startOfDay(parseDateOnly(from));
      if (to) query.paymentDate.$lte = endOfDay(parseDateOnly(to));
    }

    const pageNum = Math.max(1, parseInt(page) || 1);
    const limitNum = Math.max(1, parseInt(limit) || 20);
    const skip = (pageNum - 1) * limitNum;

    const [payments, total] = await Promise.all([
      Payment.find(query)
        .populate("account", "accountNumber productName")
        .populate("customer", "fullName customerId")
        .populate("collectedBy", "name username")
        .sort({ paymentDate: -1 })
        .skip(skip)
        .limit(limitNum),
      Payment.countDocuments(query),
    ]);

    return success(res, {
      payments,
      pagination: {
        page: pageNum,
        limit: limitNum,
        total,
        pages: Math.ceil(total / limitNum) || 1,
      },
    });
  } catch (err) {
    return error(res, "Failed to fetch payments", 500, err);
  }
}

export async function getPayment(req, res) {
  try {
    const payment = await Payment.findById(req.params.id)
      .populate("account")
      .populate("customer")
      .populate("collectedBy", "name username");
    if (!payment) return error(res, "Payment not found", 404);
    return success(res, payment);
  } catch (err) {
    return error(res, "Failed to fetch payment", 500, err);
  }
}

export async function createPayment(req, res) {
  try {
    const { accountId, amount, paymentDate, notes } = req.body;
    if (!accountId || !amount) {
      return error(res, "Account and amount are required", 400);
    }

    const account = await Account.findById(accountId).populate("plan");
    if (!account) return error(res, "Account not found", 404);
    if (account.status !== "active") {
      return error(res, "Payments can only be recorded on active accounts", 400);
    }

    const paymentAmount = Number(amount);
    if (paymentAmount <= 0) {
      return error(res, "Payment amount must be greater than zero", 400);
    }

    const pDate = paymentDate ? new Date(paymentDate) : new Date();
    
    // --- LATE FEE LOGIC START ---
    let lateFee = 0;
    if (account.nextDueDate) {
      const settings = await Settings.findOne({ key: "system" });
      const graceDays = settings?.gracePeriodDays ?? 0;
      const finalDueDate = addDays(account.nextDueDate, graceDays);
      
      // If current payment date is strictly after the due date + grace period
      if (startOfDay(pDate) > startOfDay(finalDueDate)) {
        lateFee = 2000; 
      }
    }

    // Apply the penalty to the account balances FIRST before deducting payment
    if (lateFee > 0) {
      account.totalAmount += lateFee;
      account.remainingBalance += lateFee;
    }
    // --- LATE FEE LOGIC END ---

    if (paymentAmount > account.remainingBalance) {
      return error(res, `Payment amount cannot exceed the remaining balance of PKR ${account.remainingBalance.toLocaleString()}`, 400);
    }

    const balanceBefore = account.remainingBalance;
    account.remainingBalance = Math.max(0, balanceBefore - paymentAmount);
    const balanceAfter = account.remainingBalance;

    account.paidInstallments += 1;
    account.totalPaid += paymentAmount;

    const frequency = account.plan?.frequency || "monthly";

    if (account.remainingBalance <= 0) {
      account.status = "completed";
      account.remainingBalance = 0;
    } else {
      account.nextDueDate = computeNextDueDate(
        account.nextDueDate || new Date(),
        frequency
      );
    }

    await account.save();

    const payment = await Payment.create({
      account: account._id,
      customer: account.customer,
      amount: paymentAmount,
      lateFeeApplied: lateFee, 
      paymentDate: pDate,
      collectedBy: req.user._id,
      notes: notes || "",
      balanceBefore,
      balanceAfter,
      installmentNumber: account.paidInstallments,
    });

    const receipt = await Receipt.create({
      payment: payment._id,
      account: account._id,
      customer: account.customer,
      productName: account.productName,
      paymentAmount,
      lateFeeApplied: lateFee, 
      previousBalance: balanceBefore,
      currentBalance: balanceAfter,
      totalPaid: account.totalPaid,
      remainingBalance: account.remainingBalance,
      employeeName: req.user.name,
    });

    await refreshCustomerStatus(account.customer);

    await writeAudit({
      userId: req.user._id,
      action: "PAYMENT",
      module: "Payments",
      details: `Payment ${payment.paymentId} of ${paymentAmount} for account ${account.accountNumber}${lateFee > 0 ? ` (Included Late Fee: ${lateFee})` : ''}`,
      ipAddress: getClientIp(req),
    });

    const populatedPayment = await Payment.findById(payment._id)
      .populate("account")
      .populate("customer")
      .populate("collectedBy", "name username");
    const populatedReceipt = await Receipt.findById(receipt._id)
      .populate("customer")
      .populate("account");

    return success(
      res,
      { payment: populatedPayment, receipt: populatedReceipt },
      "Payment recorded",
      201
    );
  } catch (err) {
    return error(res, "Failed to record payment", 500, err);
  }
}