import { Router } from "express";
import {
  getDashboardStats,
  getDailyReport,
  getMonthlyReport,
  getDefaultersReport,
  getEmployeeReport,
  exportDailyExcel,
  exportMonthlyPdf,
  listAuditLogs,
} from "../controllers/report.controller.js";
import { authMiddleware } from "../middleware/auth.middleware.js";
import { adminOnly } from "../middleware/role.middleware.js";

const router = Router();

router.get("/dashboard", authMiddleware, getDashboardStats);

router.use(authMiddleware, adminOnly);
router.get("/daily", getDailyReport);
router.get("/monthly", getMonthlyReport);
router.get("/defaulters", getDefaultersReport);
router.get("/employee", getEmployeeReport);
router.get("/daily/excel", exportDailyExcel);
router.get("/monthly/pdf", exportMonthlyPdf);
router.get("/audit", listAuditLogs);

export default router;
