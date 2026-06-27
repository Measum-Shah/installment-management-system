import mongoose from "mongoose";

const auditLogSchema = new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
  action: {
    type: String,
    enum: [
      "LOGIN",
      "LOGOUT",
      "CREATE",
      "UPDATE",
      "DELETE",
      "PAYMENT",
      "BACKUP",
      "RESTORE",
    ],
    required: true,
  },
  module: { type: String, default: "" },
  details: { type: String, default: "" },
  ipAddress: { type: String, default: "" },
  timestamp: { type: Date, default: Date.now },
});

auditLogSchema.index({ timestamp: -1 });
auditLogSchema.index({ user: 1, action: 1 });

const AuditLog = mongoose.model("AuditLog", auditLogSchema);
export default AuditLog;
