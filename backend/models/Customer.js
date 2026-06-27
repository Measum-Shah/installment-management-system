import mongoose from "mongoose";
import { getNextSequence, pad } from "../utils/sequence.js";

const customerSchema = new mongoose.Schema({
  customerId: { type: String, unique: true }, // auto: CUST-0001
  fullName: { type: String, required: true, trim: true },
  fatherName: { type: String, trim: true, default: "" },
  cnic: {
    type: String,
    unique: true,
    required: true,
    trim: true,
    match: [/^\d{5}-\d{7}-\d{1}$/, "Invalid CNIC format"],
  },
  dob: { type: Date },
  gender: { type: String, enum: ["Male", "Female", "Other"] },
  phone: { type: String, trim: true, default: "" },
  phone2: { type: String, trim: true, default: "" },
  address: { type: String, trim: true, default: "" },
  city: { type: String, trim: true, default: "" },
  cnicFrontUrl: { type: String, default: "" },
  cnicBackUrl: { type: String, default: "" },
  photoUrl: { type: String, default: "" },
  status: {
    type: String,
    enum: ["active", "completed", "defaulter"],
    default: "active",
  },
  isDeleted: { type: Boolean, default: false },
  createdAt: { type: Date, default: Date.now },
});

customerSchema.index({ fullName: "text", cnic: "text", phone: "text" });

customerSchema.pre("save", async function preSave() {
  if (!this.customerId) {
    const seq = await getNextSequence("customerId");
    this.customerId = `CUST-${pad(seq, 4)}`;
  }
});

const Customer = mongoose.model("Customer", customerSchema);
export default Customer;

