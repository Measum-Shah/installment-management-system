import { Router } from "express";
import {
  listCustomers,
  getCustomer,
  createCustomer,
  updateCustomer,
  deleteCustomer,
  searchCustomers,
  globalSearch,
} from "../controllers/customer.controller.js";
import { authMiddleware } from "../middleware/auth.middleware.js";
import { adminOnly } from "../middleware/role.middleware.js";
import { upload } from "../config/multer.js"; 

const router = Router();

router.use(authMiddleware);

router.get("/search", searchCustomers);
router.get("/global", globalSearch);
router.get("/", listCustomers);
router.get("/:id", getCustomer);

const fileFields = [
  { name: "cnicFront", maxCount: 1 },
  { name: "cnicBack", maxCount: 1 },
  { name: "photo", maxCount: 1 }
];

router.post("/", adminOnly, upload.fields(fileFields), createCustomer);
router.put("/:id", adminOnly, upload.fields(fileFields), updateCustomer);
router.delete("/:id", adminOnly, deleteCustomer);

export default router;