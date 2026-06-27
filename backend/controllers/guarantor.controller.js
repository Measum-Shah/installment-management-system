import Guarantor from "../models/Guarantor.js";
import Account from "../models/Account.js";
import { uploadToCloudinary } from "../utils/cloudinaryUpload.js";
import { success, error, getClientIp, writeAudit } from "../utils/helpers.js";

export async function listGuarantors(req, res) {
  try {
    const { search = "" } = req.query;

    // FIX: Replaced the old N+1 pattern (find all guarantors, then
    // countDocuments per guarantor in a loop) with a single aggregation
    // pipeline that joins the Account collection and counts in one query.
    const matchStage = search
      ? {
          $match: {
            $or: [
              { fullName: { $regex: search, $options: "i" } },
              { cnic: { $regex: search, $options: "i" } },
              { phone: { $regex: search, $options: "i" } },
            ],
          },
        }
      : { $match: {} };

    const guarantors = await Guarantor.aggregate([
      matchStage,
      { $sort: { fullName: 1 } },
      {
        $lookup: {
          from: "accounts",          // MongoDB collection name (lowercase + plural)
          localField: "_id",
          foreignField: "guarantor",
          as: "linkedAccounts",
        },
      },
      {
        $addFields: {
          accountCount: { $size: "$linkedAccounts" },
        },
      },
      {
        $project: {
          linkedAccounts: 0,         // Drop the raw joined array, keep only the count
        },
      },
    ]);

    return success(res, guarantors);
  } catch (err) {
    return error(res, "Failed to fetch guarantors", 500, err);
  }
}

export async function getGuarantor(req, res) {
  try {
    const guarantor = await Guarantor.findById(req.params.id);
    if (!guarantor) return error(res, "Guarantor not found", 404);

    const accounts = await Account.find({ guarantor: guarantor._id })
      .populate("customer", "fullName customerId phone cnic")
      .populate("plan", "itemName planId");

    return success(res, { guarantor, accounts });
  } catch (err) {
    return error(res, "Failed to fetch guarantor", 500, err);
  }
}

export async function createGuarantor(req, res) {
  try {
    const data = { ...req.body };

    if (req.files?.cnicFront?.[0]) {
      data.cnicFrontUrl = await uploadToCloudinary(req.files.cnicFront[0].buffer, "cnic");
    }
    if (req.files?.cnicBack?.[0]) {
      data.cnicBackUrl = await uploadToCloudinary(req.files.cnicBack[0].buffer, "cnic");
    }

    const guarantor = await Guarantor.create(data);

    await writeAudit({
      userId: req.user._id,
      action: "CREATE",
      module: "Guarantors",
      details: `Created guarantor ${guarantor.fullName}`,
      ipAddress: getClientIp(req),
    });

    return success(res, guarantor, "Guarantor created", 201);
  } catch (err) {
    if (err.code === 11000) return error(res, "Guarantor CNIC already exists", 400, err);
    if (err.name === "ValidationError") return error(res, err.message, 400, err);
    return error(res, "Failed to create guarantor", 500, err);
  }
}

export async function updateGuarantor(req, res) {
  try {
    const guarantor = await Guarantor.findById(req.params.id);
    if (!guarantor) return error(res, "Guarantor not found", 404);

    const fields = ["fullName", "fatherName", "cnic", "phone", "relationship", "address"];
    fields.forEach((field) => {
      if (req.body[field] !== undefined) guarantor[field] = req.body[field];
    });

    if (req.files?.cnicFront?.[0]) {
      guarantor.cnicFrontUrl = await uploadToCloudinary(req.files.cnicFront[0].buffer, "cnic");
    }
    if (req.files?.cnicBack?.[0]) {
      guarantor.cnicBackUrl = await uploadToCloudinary(req.files.cnicBack[0].buffer, "cnic");
    }

    await guarantor.save();

    await writeAudit({
      userId: req.user._id,
      action: "UPDATE",
      module: "Guarantors",
      details: `Updated guarantor ${guarantor.fullName}`,
      ipAddress: getClientIp(req),
    });

    return success(res, guarantor, "Guarantor updated");
  } catch (err) {
    return error(res, "Failed to update guarantor", 500, err);
  }
}