const express = require("express");
const router = express.Router();
const courtController = require("../controller/courtController");
const requireAuth = require("../middleware/requireAuth");
const requireOrganizer = require("../middleware/requireOrganizer");

router.get("/", requireAuth, courtController.listCourts);
router.get("/mvp", requireAuth, courtController.getRecentMvp);
router.post("/", requireAuth, requireOrganizer, courtController.createCourt);

module.exports = router;
