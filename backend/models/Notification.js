import mongoose from "mongoose";

const notificationSchema = new mongoose.Schema({
  type: {
    type: String,
    enum: ["overdue", "upcoming", "backup", "system"],
    required: true,
  },
  title: { type: String, required: true },
  message: { type: String, default: "" },
  accountId: { type: mongoose.Schema.Types.ObjectId, ref: "Account" },
  daysOverdue: { type: Number },
  status: { type: String, enum: ["success", "failed"], default: "success" },
  isRead: { type: Boolean, default: false },
  createdAt: { type: Date, default: Date.now },
});

notificationSchema.index({ isRead: 1, createdAt: -1 });

const Notification = mongoose.model("Notification", notificationSchema);
export default Notification;
