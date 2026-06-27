import { Router } from "express";
import {
  getBackupList,
  manualBackup,
  restoreFromBackup,
  verifyBackupFile,
} from "../controllers/backup.controller.js";
import { authMiddleware } from "../middleware/auth.middleware.js";
import { adminOnly } from "../middleware/role.middleware.js";

const router = Router();

router.use(authMiddleware, adminOnly);

router.get("/list", getBackupList);
router.post("/manual", manualBackup);
router.post("/restore/:filename", restoreFromBackup);
router.get("/verify/:filename", verifyBackupFile);

export default router;