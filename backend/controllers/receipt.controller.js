import Receipt from "../models/Receipt.js";
import { generateReceiptPdf } from "../utils/pdf.js";
import { success, error } from "../utils/helpers.js";

export async function getReceipt(req, res) {
  try {
    const receipt = await Receipt.findById(req.params.id)
      .populate("customer", "fullName customerId cnic phone")
      .populate("account", "accountNumber productName")
      .populate("payment", "paymentId paymentDate installmentNumber");

    if (!receipt) return error(res, "Receipt not found", 404);
    return success(res, receipt);
  } catch (err) {
    return error(res, "Failed to fetch receipt", 500, err);
  }
}

export async function getReceiptPdf(req, res) {
  try {
    const receipt = await Receipt.findById(req.params.id)
      .populate("customer", "fullName customerId cnic phone")
      .populate("account", "accountNumber productName")
      .populate("payment", "paymentId paymentDate installmentNumber");

    if (!receipt) return error(res, "Receipt not found", 404);

    const pdfBuffer = await generateReceiptPdf(receipt);
    res.setHeader("Content-Type", "application/pdf");
    res.setHeader(
      "Content-Disposition",
      `attachment; filename="${receipt.receiptNumber}.pdf"`
    );
    return res.send(pdfBuffer);
  } catch (err) {
    console.error("PDF generation error:", err); // <-- add this
    return error(res, "Failed to generate PDF", 500, err);
  }
}

export async function listReceipts(req, res) {
  try {
    const { search = "", page = 1, limit = 20 } = req.query;
    const query = {};

    if (search) {
      query.$or = [
        { receiptNumber: { $regex: search, $options: "i" } },
        { productName: { $regex: search, $options: "i" } },
        { employeeName: { $regex: search, $options: "i" } },
      ];
    }

    const skip = (Number(page) - 1) * Number(limit);
    const [receipts, total] = await Promise.all([
      Receipt.find(query)
        .populate("customer", "fullName customerId")
        .populate("account", "accountNumber")
        .sort({ printedAt: -1 })
        .skip(skip)
        .limit(Number(limit)),
      Receipt.countDocuments(query),
    ]);

    return success(res, {
      receipts,
      pagination: {
        page: Number(page),
        limit: Number(limit),
        total,
        pages: Math.ceil(total / Number(limit)) || 1,
      },
    });
  } catch (err) {
    return error(res, "Failed to fetch receipts", 500, err);
  }
}

export async function getAccountReceipts(req, res) {
  try {
    const receipts = await Receipt.find({ account: req.params.id })
      .populate("customer", "fullName customerId")
      .sort({ printedAt: -1 });
    return success(res, receipts);
  } catch (err) {
    return error(res, "Failed to fetch account receipts", 500, err);
  }
}
