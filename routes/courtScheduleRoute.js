const express = require("express");
const router = express.Router();
const courtScheduleController = require("../controller/courtScheduleController");
const auth = require("../middleware/requireAuth");
router.post("/schedule", auth, courtScheduleController.createCourtSchedule);
module.exports = router;