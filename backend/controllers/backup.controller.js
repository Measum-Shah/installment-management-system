import fs from "fs/promises";
import path from "path";
import { fileURLToPath } from "url";
import {
  createBackup,
  listBackups,
  restoreBackup,
  verifyBackup,
} from "../utils/backup.js";
import { success, error, getClientIp, writeAudit } from "../utils/helpers.js";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const backupsDir = path.join(__dirname, "..", "backups");

export async function getBackupList(req, res) {
  try {
    const backups = await listBackups();
    return success(res, { backups });
  } catch (err) {
    return error(res, "Failed to list backups", 500, err);
  }
}

export async function manualBackup(req, res) {
  try {
    const result = await createBackup();
    await writeAudit({
      userId: req.user._id,
      action: "BACKUP",
      module: "Backup",
      details: `Manual backup created: ${result.filename}`,
      ipAddress: getClientIp(req),
    });
    return success(res, result, "Backup created successfully");
  } catch (err) {
    console.error("BACKUP ERROR:", err.message, err.stack);
    return error(res, "Manual backup failed", 500, err);
  }
}

export async function restoreFromBackup(req, res) {
  try {
    const { filename } = req.params;
    const result = await restoreBackup(filename);
    await writeAudit({
      userId: req.user._id,
      action: "RESTORE",
      module: "Backup",
      details: `Restored backup ${filename}`,
      ipAddress: getClientIp(req),
    });
    return success(res, result, "Backup restored successfully");
  } catch (err) {
    return error(res, "Restore failed", 500, err);
  }
}

export async function verifyBackupFile(req, res) {
  try {
    const result = await verifyBackup(req.params.filename);
    return success(res, result, "Backup verified");
  } catch (err) {
    return error(res, "Backup verification failed", 500, err);
  }
}

export async function ensureBackupDir() {
  await fs.mkdir(backupsDir, { recursive: true });
}