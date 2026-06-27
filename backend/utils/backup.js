import fs from "fs/promises";
import path from "path";
import { fileURLToPath } from "url";
import mongoose from "mongoose";
import Notification from "../models/Notification.js";
import { reviveDocument } from "./mongoRevive.js";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const backupsDir = path.join(__dirname, "..", "backups");

const COLLECTIONS = [
  "users",
  "customers",
  "guarantors",
  "installmentplans",
  "accounts",
  "payments",
  "receipts",
  "auditlogs",
  "notifications",
  "settings",
  "counters",
];

// Returns the next available filename for today.
// e.g. first call  → "2026-06-27.json"
//      second call → "2026-06-27_2.json"
//      third call  → "2026-06-27_3.json"
async function resolveFilename(dateStr) {
  await fs.mkdir(backupsDir, { recursive: true });
  const files = await fs.readdir(backupsDir);

  const base = `${dateStr}.json`;
  if (!files.includes(base)) return base;

  const suffixRe = new RegExp(`^${dateStr}_(\\d+)\\.json$`);
  let max = 1;
  for (const f of files) {
    const m = f.match(suffixRe);
    if (m) max = Math.max(max, parseInt(m[1], 10));
  }
  return `${dateStr}_${max + 1}.json`;
}

export async function exportAllCollections(filePath) {
  if (mongoose.connection.readyState !== 1 || !mongoose.connection.db) {
    throw new Error("Database is not connected; cannot create backup");
  }
  const db = mongoose.connection.db;
  const collections = {};

  for (const name of COLLECTIONS) {
    try {
      const docs = await db.collection(name).find().toArray();
      collections[name] = docs;
      console.log(`  [Backup] ${name}: ${docs.length} docs`);
    } catch (_) {
      collections[name] = [];
    }
  }

  const payload = JSON.stringify(
    { exportedAt: new Date().toISOString(), collections },
    null,
    2
  );

  await fs.writeFile(filePath, payload, "utf8");
}

export async function createBackup() {
  await fs.mkdir(backupsDir, { recursive: true });

  const dateStr = new Date().toISOString().slice(0, 10);
  const filename = await resolveFilename(dateStr);
  const filePath = path.join(backupsDir, filename);

  await exportAllCollections(filePath);

  // fs.stat MUST be called after the file is written
  const stats = await fs.stat(filePath);

  try {
    await Notification.create({
      type: "backup",
      title: "Manual Backup",
      message: `Backup ${filename} saved locally`,
      status: "success",
    });
  } catch (err) {
    console.warn("[Backup] Notification failed (non-fatal):", err.message);
  }

  return { filename, size: stats.size, path: filePath };
}

export async function listBackups() {
  await fs.mkdir(backupsDir, { recursive: true });
  const files = await fs.readdir(backupsDir);
  const jsonFiles = files.filter((f) => f.endsWith(".json"));

  const backups = await Promise.all(
    jsonFiles.map(async (filename) => {
      const filePath = path.join(backupsDir, filename);
      const stats = await fs.stat(filePath);
      return {
        filename,
        date: filename.replace(".json", ""),
        size: stats.size,
        status: "success",
      };
    })
  );

  return backups.sort((a, b) => b.date.localeCompare(a.date));
}

export async function verifyBackup(filename) {
  const filePath = path.join(backupsDir, filename);
  const content = await fs.readFile(filePath, "utf8");
  const data = JSON.parse(content);

  if (!data.collections) throw new Error("Invalid backup format");

  const counts = Object.fromEntries(
    Object.entries(data.collections).map(([key, docs]) => [key, docs.length])
  );
  return { valid: true, exportedAt: data.exportedAt, counts };
}

export async function restoreBackup(filename) {
  const filePath = path.join(backupsDir, filename);
  const content = await fs.readFile(filePath, "utf8");
  const data = JSON.parse(content);

  if (!data.collections) throw new Error("Invalid backup format");

  const db = mongoose.connection.db;

  for (const [collectionName, docs] of Object.entries(data.collections)) {
    const originalCollection = db.collection(collectionName);
    const backupTempName = `${collectionName}_backup_${Date.now()}`;

    try {
      const colls = await db.listCollections({ name: collectionName }).toArray();
      if (colls.length > 0) {
        await originalCollection.rename(backupTempName);
      }

      if (docs.length > 0) {
        await db
          .collection(collectionName)
          .insertMany(docs.map((doc) => reviveDocument(doc)));
      }
      await db.collection(backupTempName).drop().catch(() => {});
    } catch (err) {
      await db.collection(collectionName).drop().catch(() => {});
      const tempColls = await db
        .listCollections({ name: backupTempName })
        .toArray();
      if (tempColls.length > 0) {
        await db.collection(backupTempName).rename(collectionName);
      }
      throw new Error(
        `Restore failed on ${collectionName}: ${err.message}. Data safely rolled back.`
      );
    }
  }

  return { restored: true, filename, collections: Object.keys(data.collections) };
}