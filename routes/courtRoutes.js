const express = require("express");
const router = express.Router();
const courtController = require("../controller/courtController");
const requireAuth = require("../middleware/requireAuth");
const requireOrganizer = require("../middleware/requireOrganizer");

// Public — anonymous visitors browse the dashboard before logging in
router.get("/", courtController.listCourts);
router.get("/mvp", courtController.getRecentMvp);
router.post("/", requireAuth, requireOrganizer, courtController.createCourt);

module.exports = router;
