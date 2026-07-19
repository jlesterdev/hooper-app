const courtScheduleService = require("../services/courtScheduleService");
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