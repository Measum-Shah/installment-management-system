import { Router } from "express";
import {
  login,
  logout,
  me,
  changePassword,
  getSettings,
  updateSettings,
  getRecentActivity,
} from "../controllers/auth.controller.js";
import { authMiddleware } from "../middleware/auth.middleware.js";
import { adminOnly } from "../middleware/role.middleware.js";

const router = Router();

router.post("/login", login);
router.post("/logout", authMiddleware, logout);
router.get("/me", authMiddleware, me);
router.post("/change-password", authMiddleware, changePassword);
router.get("/settings", authMiddleware, adminOnly, getSettings);
router.put("/settings", authMiddleware, adminOnly, updateSettings);
router.get("/activity", authMiddleware, getRecentActivity);

export default router;
