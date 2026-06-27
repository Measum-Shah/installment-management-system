import { cloudinary } from "../config/cloudinary.js";

/**
 * Upload a buffer to Cloudinary.
 * @param {Buffer} buffer
 * @param {"cnic"|"photos"} folder
 * @returns {Promise<string>} secure_url
 */
export function uploadToCloudinary(buffer, folder) {
  return new Promise((resolve, reject) => {
    const stream = cloudinary.uploader.upload_stream(
      { folder: `ims/${folder}`, resource_type: "image" },
      (err, result) => {
        if (err) reject(err);
        else resolve(result.secure_url);
      }
    );
    stream.end(buffer);
  });
}