import { Router } from "express";
import {
  getReceipt,
  getReceiptPdf,
  listReceipts,
} from "../controllers/receipt.controller.js";
import { authMiddleware } from "../middleware/auth.middleware.js";

const router = Router();

router.use(authMiddleware);

router.get("/", listReceipts);
router.get("/:id/pdf", getReceiptPdf);
router.get("/:id", getReceipt);

export default router;
