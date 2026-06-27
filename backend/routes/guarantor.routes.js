import { Router } from "express";
import {
  listGuarantors,
  getGuarantor,
  createGuarantor,
  updateGuarantor
} from "../controllers/guarantor.controller.js";
import { authMiddleware } from "../middleware/auth.middleware.js";
import { adminOnly } from "../middleware/role.middleware.js";
import { upload } from "../config/multer.js";

const router = Router();

router.use(authMiddleware);

router.get("/", listGuarantors);
router.get("/:id", getGuarantor);

const fileFields = [
  { name: "cnicFront", maxCount: 1 },
  { name: "cnicBack", maxCount: 1 }
];

router.post("/", adminOnly, upload.fields(fileFields), createGuarantor);
router.put("/:id", adminOnly, upload.fields(fileFields), updateGuarantor);

export default router;