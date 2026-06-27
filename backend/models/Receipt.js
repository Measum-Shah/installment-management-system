import mongoose from "mongoose";
import { getNextSequence, pad } from "../utils/sequence.js";

const receiptSchema = new mongoose.Schema({
  receiptNumber: { type: String, unique: true },
  payment: { type: mongoose.Schema.Types.ObjectId, ref: "Payment" },
  account: { type: mongoose.Schema.Types.ObjectId, ref: "Account" },
  customer: { type: mongoose.Schema.Types.ObjectId, ref: "Customer" },
  productName: { type: String, default: "" },
  paymentAmount: { type: Number, required: true },
  lateFeeApplied: { type: Number, default: 0 }, // NEW FIELD
  previousBalance: { type: Number, required: true },
  currentBalance: { type: Number, required: true },
  totalPaid: { type: Number, required: true },
  remainingBalance: { type: Number, required: true },
  employeeName: { type: String, default: "" },
  printedAt: { type: Date, default: Date.now },
});

receiptSchema.pre("save", async function preSave() {
  if (!this.receiptNumber) {
    const seq = await getNextSequence("receiptNumber");
    this.receiptNumber = `RCP-${pad(seq, 4)}`;
  }
});

const Receipt = mongoose.model("Receipt", receiptSchema);
export default Receipt;