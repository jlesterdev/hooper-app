const express = require("express");
const router = express.Router();
const reportController = require("../controller/reportController");
const requireAuth = require("../middleware/requireAuth");
const requireOrganizer = require("../middleware/requireOrganizer");

router.get("/stats", requireAuth, requireOrganizer, reportController.getStats);
router.get("/receivable", requireAuth, requireOrganizer, reportController.getReceivable);
router.get("/games", requireAuth, requireOrganizer, reportController.getGamesReport);

module.exports = router;
