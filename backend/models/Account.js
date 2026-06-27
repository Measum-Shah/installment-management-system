import mongoose from "mongoose";
import { getNextSequence, pad } from "../utils/sequence.js";

const accountSchema = new mongoose.Schema({
  accountNumber: { type: String, unique: true },
  customer: { type: mongoose.Schema.Types.ObjectId, ref: "Customer" },
  guarantor: { type: mongoose.Schema.Types.ObjectId, ref: "Guarantor" },
  plan: { type: mongoose.Schema.Types.ObjectId, ref: "InstallmentPlan" },
  productName: { type: String, trim: true, default: "" },
  serialNumber: { type: String, trim: true, default: "" },
  saleDate: { type: Date, default: Date.now },
  totalAmount: { type: Number, required: true },
  downPayment: { type: Number, default: 0 },
  installmentAmount: { type: Number, required: true },
  totalInstallments: { type: Number, required: true },
  paidInstallments: { type: Number, default: 0 },
  totalPaid: { type: Number, default: 0 },
  remainingBalance: { type: Number, required: true },
  status: {
    type: String,
    enum: ["active", "completed", "defaulted", "cancelled"],
    default: "active",
  },
  nextDueDate: { type: Date },
  createdBy: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
});

accountSchema.index({ customer: 1, status: 1 });

accountSchema.pre("save", async function preSave() {
  if (!this.accountNumber) {
    const seq = await getNextSequence("accountNumber");
    this.accountNumber = `ACC-${pad(seq, 4)}`;
  }
});

const Account = mongoose.model("Account", accountSchema);
export default Account;
