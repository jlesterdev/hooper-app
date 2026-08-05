const db = require("../db/db");
const courtScheduleService = require("../services/courtScheduleService");
const asyncHandler = require("../utils/asyncHandler");

exports.createCourtSchedule = async (req, res) => {
    try {
        const organizerId = req.session.user.id;
        const result = await courtScheduleService.createCourtSchedule(req.body, organizerId);
        res.json(result);
    } catch (err) {
        console.error(err);
        res.status(400).json({ message: err.message });
    }
};

// ================= LIST COURTS (public browse) =================
exports.listCourts = asyncHandler(async (req, res) => {
  const { eventDate, page, limit } = req.query;

  const result = await courtScheduleService.courtList({
    eventDate, // e.g. "2026-08-05" — undefined is fine, service defaults it
    page: parseInt(page, 10) || 1,
    limit: parseInt(limit, 10) || 20,
  });

  res.json(result);
});