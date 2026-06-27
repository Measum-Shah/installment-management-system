import mongoose from "mongoose";

const guarantorSchema = new mongoose.Schema({
  fullName: { type: String, required: true, trim: true },
  fatherName: { type: String, trim: true, default: "" },
  cnic: {
    type: String,
    unique: true,
    required: true,
    trim: true,
    match: [/^\d{5}-\d{7}-\d{1}$/, "Invalid CNIC format"],
  },
  phone: { type: String, trim: true, default: "" },
  relationship: { type: String, trim: true, default: "" },
  address: { type: String, trim: true, default: "" },
  cnicFrontUrl: { type: String, default: "" },
  cnicBackUrl: { type: String, default: "" },
});

guarantorSchema.index({ fullName: "text", cnic: "text", phone: "text" });

const Guarantor = mongoose.model("Guarantor", guarantorSchema);
export default Guarantor;

