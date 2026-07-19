const express = require("express");
const router = express.Router();
const profileController = require("../controller/profileController");
const requireAuth = require("../middleware/requireAuth");

router.get("/me", requireAuth, profileController.getMyProfile);
router.get("/user/:username", requireAuth, profileController.getPublicProfile);
router.put("/me/bio", requireAuth, profileController.updateBio);
router.put("/me/photo", requireAuth, profileController.updatePhoto);
router.put("/me/cover", requireAuth, profileController.updateCover);
router.put("/me/jersey-number", requireAuth, profileController.updateJerseyNumber);

module.exports = router;