import mongoose from "mongoose";
import { getNextSequence, pad } from "../utils/sequence.js";

const paymentSchema = new mongoose.Schema({
  paymentId: { type: String, unique: true },
  account: { type: mongoose.Schema.Types.ObjectId, ref: "Account" },
  customer: { type: mongoose.Schema.Types.ObjectId, ref: "Customer" },
  amount: { type: Number, required: true },
  lateFeeApplied: { type: Number, default: 0 }, // NEW FIELD
  paymentDate: { type: Date, default: Date.now },
  collectedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
  notes: { type: String, default: "" },
  balanceBefore: { type: Number, required: true },
  balanceAfter: { type: Number, required: true },
  installmentNumber: { type: Number, required: true },
});

paymentSchema.index({ account: 1, paymentDate: -1 });

paymentSchema.pre("save", async function preSave() {
  if (!this.paymentId) {
    const seq = await getNextSequence("paymentId");
    this.paymentId = `PAY-${pad(seq, 4)}`;
  }
});

const Payment = mongoose.model("Payment", paymentSchema);
export default Payment;