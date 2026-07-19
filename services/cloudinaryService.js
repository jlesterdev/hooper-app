const cloudinary = require("cloudinary").v2;
require("dotenv").config();

cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET,
});

/**
 * Uploads a base64 image string (or a plain URL, which Cloudinary also accepts)
 * and returns the hosted secure URL. For testing purposes only — uploads
 * go to a temporary "courtside/courts" folder in your Cloudinary account.
 */
exports.uploadCourtPhoto = async function uploadCourtPhoto(base64OrUrl) {
  if (!base64OrUrl) return null;

  try {
    const result = await cloudinary.uploader.upload(base64OrUrl, {
      folder: "hooper/courts",
      resource_type: "image",
    });
    return result.secure_url;
  } catch (err) {
    console.error("Cloudinary upload failed:", err);
    throw new Error("Failed to upload court photo. Please try again.");
  }
};