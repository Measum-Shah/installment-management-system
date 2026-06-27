import { Router } from "express";
import {
  listPlans,
  getPlan,
  createPlan,
  updatePlan,
  togglePlan,
} from "../controllers/plan.controller.js";
import { authMiddleware } from "../middleware/auth.middleware.js";
import { adminOnly } from "../middleware/role.middleware.js";

const router = Router();

router.use(authMiddleware);

router.get("/", listPlans);
router.get("/:id", getPlan);
router.post("/", adminOnly, createPlan);
router.put("/:id", adminOnly, updatePlan);
router.patch("/:id/toggle", adminOnly, togglePlan);

export default router;
