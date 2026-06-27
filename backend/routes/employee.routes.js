import { Router } from "express";
import {
  listEmployees,
  createEmployee,
  updateEmployee,
  disableEmployee,
  resetEmployeePassword,
  listUsersForReports,
} from "../controllers/employee.controller.js";
import { authMiddleware } from "../middleware/auth.middleware.js";
import { adminOnly } from "../middleware/role.middleware.js";

const router = Router();

router.use(authMiddleware, adminOnly);

router.get("/", listEmployees);
router.post("/", createEmployee);
router.put("/:id", updateEmployee);
router.patch("/:id/disable", disableEmployee);
router.patch("/:id/reset-password", resetEmployeePassword);
router.get("/reports/users", listUsersForReports);

export default router;
