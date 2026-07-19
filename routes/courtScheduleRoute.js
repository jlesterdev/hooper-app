const express = require("express");
const router = express.Router();
const courtScheduleController = require("../controller/courtScheduleController");
const auth = require("../middleware/requireAuth");
router.post("/schedule", auth, courtScheduleController.createCourtSchedule);
router.get("/", courtScheduleController.listCourts);
router.get("/mvp", courtScheduleController.getMvp);
module.exports = router;