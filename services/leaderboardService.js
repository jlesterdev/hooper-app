const db = require("../db/db");
const leaderboardRepository = require("../repositories/leaderboardRepository");

const WINDOW_DAYS = 14;

exports.getTopPlayers = async function getTopPlayers() {
    const since = new Date();
    since.setDate(since.getDate() - WINDOW_DAYS);
    const sinceDate = since.toISOString().slice(0, 10); // YYYY-MM-DD

    const result = await leaderboardRepository.listTopPlayersSince(db, sinceDate);

    return result.rows.map((row, i) => ({
        rank: i + 1,
        userId: row.user_id,
        name: `${row.first_name} ${row.last_name}`,
        photoUrl: row.photo_url,
        avgPoints: Number(row.avg_points),
        avgRebounds: Number(row.avg_rebounds),
        avgAssists: Number(row.avg_assists),
        avgSteals: Number(row.avg_steals),
        avgBlocks: Number(row.avg_blocks),
        gamesPlayed: Number(row.games_played),
    }));
};