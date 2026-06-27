import mongoose from "mongoose";

const userSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true },
  phone: { type: String, trim: true, default: "" },
  email: { type: String, trim: true, lowercase: true, default: "" },
  username: { type: String, unique: true, required: true, trim: true },
  passwordHash: { type: String, required: true },
  role: {
    type: String,
    enum: ["admin", "employee"],
    default: "employee",
  },
  isActive: { type: Boolean, default: true },
  createdAt: { type: Date, default: Date.now },
});

const User = mongoose.model("User", userSchema);
export default User;

