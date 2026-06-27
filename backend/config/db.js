import mongoose from "mongoose";
import { fixStringObjectIds } from "../utils/mongoRevive.js";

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

export async function connectDB(mongoUri) {
  if (!mongoUri) throw new Error("MONGODB_URI is required");

  mongoose.set("strictQuery", true);

  await mongoose.connect(mongoUri, {
    autoIndex: process.env.NODE_ENV !== "production",
  });

  // eslint-disable-next-line no-console
  console.log(`MongoDB connected: ${mongoose.connection.host}`);

  await fixStringObjectIds(COLLECTIONS);
}

