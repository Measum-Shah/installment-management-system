import "dotenv/config";
import express from "express";
import cors from "cors";
import cookieParser from "cookie-parser";
import { connectDB } from "./config/db.js";
import { initCloudinary } from "./config/cloudinary.js";
import { ensureDefaultAdmin } from "./controllers/auth.controller.js";
import { ensureBackupDir } from "./controllers/backup.controller.js";
import { startSchedulers } from "./utils/scheduler.js";
import { error } from "./utils/helpers.js";

import authRoutes from "./routes/auth.routes.js";
import employeeRoutes from "./routes/employee.routes.js";
import customerRoutes from "./routes/customer.routes.js";
import guarantorRoutes from "./routes/guarantor.routes.js";
import planRoutes from "./routes/plan.routes.js";
import accountRoutes from "./routes/account.routes.js";
import paymentRoutes from "./routes/payment.routes.js";
import receiptRoutes from "./routes/receipt.routes.js";
import reportRoutes from "./routes/report.routes.js";
import backupRoutes from "./routes/backup.routes.js";
import notificationRoutes from "./routes/notification.routes.js";

const app = express();
const PORT = process.env.PORT || 5000;

process.on("uncaughtException", (err) => {
  console.error("UNCAUGHT EXCEPTION:", err.message, err.stack);
});

process.on("unhandledRejection", (reason) => {
  console.error("UNHANDLED REJECTION:", reason);
});

initCloudinary();

app.use(
  cors({
    origin: process.env.FRONTEND_URL || "http://localhost:3000",
    credentials: true,
    methods: ["GET", "POST", "PUT", "PATCH", "DELETE"],
  })
);
app.use(express.json({ limit: "10mb" }));
app.use(express.urlencoded({ extended: true }));
app.use(cookieParser());

app.get("/api/health", (req, res) => {
  res.json({ success: true, message: "IMS API is running" });
});

app.use("/api/auth", authRoutes);
app.use("/api/employees", employeeRoutes);
app.use("/api/customers", customerRoutes);
app.use("/api/guarantors", guarantorRoutes);
app.use("/api/plans", planRoutes);
app.use("/api/accounts", accountRoutes);
app.use("/api/payments", paymentRoutes);
app.use("/api/receipts", receiptRoutes);
app.use("/api/reports", reportRoutes);
app.use("/api/backup", backupRoutes);
app.use("/api/notifications", notificationRoutes);

app.use((req, res) => error(res, "Route not found", 404));

app.use((err, req, res, next) => {
  console.error(err);
  return error(res, "Internal server error", 500, err);
});

async function startServer() {
  await connectDB(process.env.MONGODB_URI);
  await ensureDefaultAdmin();
  await ensureBackupDir();
  startSchedulers();

  app.listen(PORT, () => {
    console.log(`IMS backend running on port ${PORT}`);
  });
}

startServer().catch((err) => {
  console.error("Failed to start server:", err);
  process.exit(1);
});

export default app;