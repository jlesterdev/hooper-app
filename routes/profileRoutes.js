const express = require("express");
const router = express.Router();
const profileController = require("../controller/profileController");
const requireAuth = require("../middleware/requireAuth");

router.get("/me", requireAuth, profileController.getMyProfile);
router.get("/user/:username", requireAuth, profileController.getPublicProfile);
router.put("/me/bio", requireAuth, profileController.updateBio);

module.exports = router;