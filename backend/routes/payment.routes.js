import { Router } from "express";
import {
  listPayments,
  getPayment,
  createPayment,
} from "../controllers/payment.controller.js";
import { authMiddleware } from "../middleware/auth.middleware.js";

const router = Router();

router.use(authMiddleware);

router.get("/", listPayments);
router.get("/:id", getPayment);
router.post("/", createPayment);

export default router;
