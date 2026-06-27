import mongoose from "mongoose";

export async function getNextSequence(name) {
  const counters = mongoose.connection.collection("counters");
  const doc = await counters.findOneAndUpdate(
    { _id: name },
    { $inc: { seq: 1 } },
    { upsert: true, returnDocument: "after" }
  );

  const sequence = doc?.seq ?? doc?.value?.seq;
  if (!sequence) {
    throw new Error(`Failed to generate sequence for ${name}`);
  }

  return sequence;
}

export function pad(num, size) {
  return String(num).padStart(size, "0");
}
