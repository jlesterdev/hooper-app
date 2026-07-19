require("dotenv").config();
const cloudinaryService = require("./services/cloudinaryService");

// A tiny 1x1 red pixel PNG as base64, just to test the pipe
const sampleBase64 = "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=";

(async () => {
  try {
    const url = await cloudinaryService.uploadCourtPhoto(sampleBase64);
    console.log("✅ Upload succeeded! URL:", url);
  } catch (err) {
    console.error("❌ Upload failed:", err.message);
  }
})();