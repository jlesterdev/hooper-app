const asyncHandler = require("../utils/asyncHandler");
const playerStatService = require("../services/playerStatService");

function requireOrganizer(req, res) {
    if (!req.session.user || req.session.user.userType !== 1) {
        res.status(403).json({
            message: "Organizer access only."
        });
        return false;
    }

    return true;
}

function getCourtScheduleId(req) {
    const courtScheduleId = parseInt(req.params.id, 10);

    if (isNaN(courtScheduleId) || courtScheduleId <= 0) {
        throw new Error("Invalid court schedule.");
    }

    return courtScheduleId;
}

// ======================================================
// List Games
// ======================================================

exports.listGamesForStats = asyncHandler(async (req, res) => {

    if (!requireOrganizer(req, res)) {
        return;
    }

    const organizerId = req.session.user.id;

    const games =
        await playerStatService.listGamesForStats(
            organizerId
        );

    res.json({
        games
    });

});

// ======================================================
// Get Stat Sheet
// ======================================================

exports.getGameStatSheet = asyncHandler(async (req, res) => {

    if (!requireOrganizer(req, res)) {
        return;
    }

    const organizerId = req.session.user.id;

    const courtScheduleId = getCourtScheduleId(req);

    const sheet =
        await playerStatService.getGameStatSheet(
            courtScheduleId,
            organizerId
        );

    res.json(sheet);

});

// ======================================================
// Save One Player
// ======================================================

exports.savePlayerStat = asyncHandler(async (req, res) => {
    if (!requireOrganizer(req, res)) {
        return;
    }
    const organizerId = req.session.user.id;
    const courtScheduleId = getCourtScheduleId(req);
    const stat = await playerStatService.savePlayerStat(courtScheduleId, organizerId, req.body);
    res.json({ message: "Stat line saved.", stat });
});

// ======================================================
// Save Entire Stat Sheet
// ======================================================

exports.saveAllPlayerStats = asyncHandler(async (req, res) => {

    if (!requireOrganizer(req, res)) {
        return;
    }
    const organizerId = req.session.user.id;
    const courtScheduleId = getCourtScheduleId(req);
    const stats =
        await playerStatService.saveAllPlayerStats(
            courtScheduleId,
            organizerId,
            req.body.players
        );
    res.json({
        message: "Stat sheet saved.",
        stats
    });

});