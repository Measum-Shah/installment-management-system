import mongoose from "mongoose";

const settingsSchema = new mongoose.Schema({
  key: { type: String, unique: true, default: "system" },
  storeName: { type: String, default: "IMS Store" },
  storeAddress: { type: String, default: "" },
  storePhone: { type: String, default: "" },
  storeEmail: { type: String, default: "" },
  storeNtn: { type: String, default: "" },
  currency: { type: String, default: "PKR" },
  dateFormat: { type: String, default: "DD/MM/YYYY" },
  gracePeriodDays: { type: Number, default: 7 },
  lateFeePercent: { type: Number, default: 0 },
  receiptCopies: { type: Number, default: 1 },
  autoBackupEnabled: { type: Boolean, default: true },
  autoBackupTime: { type: String, default: "02:00" },
  googleDriveSyncEnabled: { type: Boolean, default: true },
});

const Settings = mongoose.model("Settings", settingsSchema);
export default Settings;
