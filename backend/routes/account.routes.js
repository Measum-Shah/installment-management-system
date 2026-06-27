import { Router } from "express";
import {
  listAccounts,
  getAccount,
  getAccountPayments,
  createAccount,
  cancelAccount,
  findAccountForPayment,
} from "../controllers/account.controller.js";
import { getAccountReceipts } from "../controllers/receipt.controller.js";
import { authMiddleware } from "../middleware/auth.middleware.js";
import { adminOnly } from "../middleware/role.middleware.js";

const router = Router();

router.use(authMiddleware);

router.get("/search/payment", findAccountForPayment);
router.get("/", listAccounts);
router.get("/:id", getAccount);
router.get("/:id/payments", getAccountPayments);
router.get("/:id/receipts", getAccountReceipts);
router.post("/", adminOnly, createAccount);
router.patch("/:id/cancel", adminOnly, cancelAccount);

export default router;
