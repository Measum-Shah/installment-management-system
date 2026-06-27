import multer from "multer";

const storage = multer.memoryStorage();

const multerInstance = multer({
  storage,
  limits: {
    fileSize: 5 * 1024 * 1024, // 5 MB limit
  },
});

// Use this middleware on any route that accepts customer/guarantor images
export const upload = multerInstance;

export const uploadCustomerFiles = multerInstance.fields([
  { name: "cnicFront", maxCount: 1 },
  { name: "cnicBack",  maxCount: 1 },
  { name: "photo",     maxCount: 1 },
]);

export const uploadGuarantorFiles = multerInstance.fields([
  { name: "cnicFront", maxCount: 1 },
  { name: "cnicBack",  maxCount: 1 },
]);