const asyncHandler = require("../utils/asyncHandler");
const leaderboardService = require("../services/leaderboardService");

// ================= TOP 10 PLAYERS, LAST 2 WEEKS (public — shown on booking page) =================
exports.getTopPlayers = asyncHandler(async (req, res) => {
    const players = await leaderboardService.getTopPlayers();
    res.json({ windowDays: 14, players });
});