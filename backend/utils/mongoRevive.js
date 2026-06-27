import mongoose from "mongoose";

const ISO_DATE_RE = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}/;

const OBJECT_ID_FIELDS = new Set([
  "_id",
  "user",
  "userId",
  "customer",
  "guarantor",
  "plan",
  "account",
  "payment",
  "collectedBy",
  "createdBy",
  "accountId",
]);

function isObjectIdString(value) {
  return typeof value === "string" && /^[a-f0-9]{24}$/i.test(value);
}

function reviveValue(key, value) {
  if (value === null || value === undefined) return value;

  if (Array.isArray(value)) {
    return value.map((item) => reviveValue(key, item));
  }

  if (typeof value === "object" && !(value instanceof Date)) {
    return reviveDocument(value);
  }

  if (isObjectIdString(value) && (key === "_id" || OBJECT_ID_FIELDS.has(key))) {
    return new mongoose.Types.ObjectId(value);
  }

  if (typeof value === "string" && ISO_DATE_RE.test(value)) {
    return new Date(value);
  }

  return value;
}

export function reviveDocument(doc) {
  const revived = {};
  for (const [key, value] of Object.entries(doc)) {
    revived[key] = reviveValue(key, value);
  }
  return revived;
}

export async function fixStringObjectIds(collectionNames) {
  const db = mongoose.connection.db;
  let fixed = 0;

  for (const name of collectionNames) {
    const collection = db.collection(name);
    const docs = await collection.find({ _id: { $type: "string" } }).toArray();

    for (const doc of docs) {
      const revived = reviveDocument(doc);
      await collection.deleteOne({ _id: doc._id });
      await collection.insertOne(revived);
      fixed += 1;
    }
  }

  if (fixed > 0) {
    // eslint-disable-next-line no-console
    console.log(`[DB] Converted ${fixed} document(s) with string _id to ObjectId`);
  }

  return fixed;
}
