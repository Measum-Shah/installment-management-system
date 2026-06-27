import mongoose from "mongoose";
import { getNextSequence, pad } from "../utils/sequence.js";

const installmentPlanSchema = new mongoose.Schema({
  planId: { type: String, unique: true }, // auto: PLAN-001
  itemName: { type: String, required: true, trim: true },
  category: {
    type: String,
    enum: [
      "Mobile Phone",
      "Electronics",
      "Motorcycle",
      "Furniture",
      "Appliances",
      "Other",
    ],
    required: true,
  },
  cashPrice: { type: Number, required: true },
  installmentPrice: { type: Number, required: true },
  downPayment: { type: Number, default: 0 },
  durationMonths: { type: Number, required: true },
  frequency: {
    type: String,
    enum: ["weekly", "biweekly", "monthly", "custom"],
    default: "monthly",
  },
  monthlyAmount: { type: Number }, // auto
  notes: { type: String, default: "" },
  isActive: { type: Boolean, default: true },
});

installmentPlanSchema.pre("save", async function preSave() {
  if (!this.planId) {
    const seq = await getNextSequence("planId");
    this.planId = `PLAN-${pad(seq, 3)}`;
  }

  const duration = Number(this.durationMonths || 0);
  const installmentPrice = Number(this.installmentPrice || 0);
  const downPayment = Number(this.downPayment || 0);
  if (duration > 0) {
    this.monthlyAmount = Math.round(
      (installmentPrice - downPayment) / duration
    );
  }
});

const InstallmentPlan = mongoose.model("InstallmentPlan", installmentPlanSchema);
export default InstallmentPlan;

