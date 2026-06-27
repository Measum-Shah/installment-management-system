import InstallmentPlan from "../models/InstallmentPlan.js";
import { success, error, getClientIp, writeAudit } from "../utils/helpers.js";

export async function listPlans(req, res) {
  try {
    const plans = await InstallmentPlan.find().sort({ createdAt: -1 });
    return success(res, plans);
  } catch (err) {
    return error(res, "Failed to fetch plans", 500, err);
  }
}

export async function getPlan(req, res) {
  try {
    const plan = await InstallmentPlan.findById(req.params.id);
    if (!plan) return error(res, "Plan not found", 404);
    return success(res, plan);
  } catch (err) {
    return error(res, "Failed to fetch plan", 500, err);
  }
}

export async function createPlan(req, res) {
  try {
    const plan = await InstallmentPlan.create(req.body);

    await writeAudit({
      userId: req.user._id,
      action: "CREATE",
      module: "Plans",
      details: `Created plan ${plan.planId}`,
      ipAddress: getClientIp(req),
    });

    return success(res, plan, "Plan created", 201);
  } catch (err) {
    return error(res, "Failed to create plan", 500, err);
  }
}

export async function updatePlan(req, res) {
  try {
    const plan = await InstallmentPlan.findByIdAndUpdate(req.params.id, req.body, {
      new: true,
      runValidators: true,
    });
    if (!plan) return error(res, "Plan not found", 404);

    await writeAudit({
      userId: req.user._id,
      action: "UPDATE",
      module: "Plans",
      details: `Updated plan ${plan.planId}`,
      ipAddress: getClientIp(req),
    });

    return success(res, plan, "Plan updated");
  } catch (err) {
    return error(res, "Failed to update plan", 500, err);
  }
}

export async function togglePlan(req, res) {
  try {
    const plan = await InstallmentPlan.findById(req.params.id);
    if (!plan) return error(res, "Plan not found", 404);

    plan.isActive = !plan.isActive;
    await plan.save();

    await writeAudit({
      userId: req.user._id,
      action: "UPDATE",
      module: "Plans",
      details: `${plan.isActive ? "Activated" : "Deactivated"} plan ${plan.planId}`,
      ipAddress: getClientIp(req),
    });

    return success(res, plan, "Plan status updated");
  } catch (err) {
    return error(res, "Failed to toggle plan", 500, err);
  }
}
