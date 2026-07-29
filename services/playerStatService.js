const db = require("../db/db");
const playerStatRepository = require("../repositories/playerStatRepository");

const STAT_FIELDS = [
    "points",
    "reboundOffensive",
    "reboundDefensive",
    "assist",
    "steal",
    "block",
    "turnover"
];

function normalizeStatLine(raw = {}) {
    const line = {};

    STAT_FIELDS.forEach(field => {
        const value = parseInt(raw[field], 10);

        if (isNaN(value) || value < 0 || value > 99) {
            throw new Error(`${field} must be a whole number between 0 and 99.`);
        }

        line[field] = value;
    });

    return line;
}

async function assertGameOwnedByOrganizer(client, courtScheduleId, organizerId) {
    const game = await playerStatRepository.findGameOwnedByOrganizer(
        client,
        courtScheduleId,
        organizerId
    );

    if (game.rows.length === 0) {
        throw new Error("Game not found.");
    }

    return game.rows[0];
}

// =====================================================
// LEFT PANEL
// =====================================================

exports.listGamesForStats = async function (organizerId) {

    const result = await playerStatRepository.listCourtSchedules(db, organizerId);

    return result.rows
        .filter(row => row.court_schedule_id !== null)
        .map(row => ({
            id: row.court_schedule_id,
            courtId: row.court_id,
            courtName: row.court_name,
            eventDate: row.event_date,
            startTime: row.start_time,
            endTime: row.end_time
        }));
};

// =====================================================
// LOAD STAT SHEET
// =====================================================

exports.getGameStatSheet = async function (courtScheduleId, organizerId) {
    await assertGameOwnedByOrganizer(db, courtScheduleId, organizerId);

    const result = await playerStatRepository.getStatSheetData(db, courtScheduleId);

    if (result.rows.length === 0) {
        throw new Error("No confirmed players found for this game.");
    }

    const first = result.rows[0];

    return {
        game: {
            id: courtScheduleId,
            courtName: first.court_name,
            streetAddress: first.street_address,
            brgyName: first.brgy_name,
            cityName: first.city_name,
            eventDate: first.event_date,
            startTime: first.start_time,
            endTime: first.end_time
        },
        players: result.rows.map(row => ({
            player_id: row.player_id,
            firstName: row.first_name,
            lastName: row.last_name,
            middleName: row.middle_name,
            pts: Number(row.points),
            oreb: Number(row.rebound_offensive),
            dreb: Number(row.rebound_defensive),
            ast: Number(row.assist),
            stl: Number(row.steal),
            blk: Number(row.block),
            tov: Number(row.turnover)
        }))
    };
};

// =====================================================
// SAVE ONE PLAYER
// =====================================================

exports.savePlayerStat = async function (courtScheduleId, organizerId, payload = {}) {
    await assertGameOwnedByOrganizer(db, courtScheduleId, organizerId);

    const playerId = parseInt(payload.player_id, 10);

    if (!playerId) {
        throw new Error("Missing player.");
    }

    const confirmed = await playerStatRepository.isConfirmedPlayer(db, courtScheduleId, playerId);

    if (confirmed.rows.length === 0) {
        throw new Error("That player isn't confirmed for this game.");
    }

    const stats = normalizeStatLine({
        points: payload.pts,
        reboundOffensive: payload.oreb,
        reboundDefensive: payload.dreb,
        assist: payload.ast,
        steal: payload.stl,
        block: payload.blk,
        turnover: payload.tov
    });

    const saved =
        await playerStatRepository.insertPlayerStat(
            db,
            {
                courtScheduleId,
                playerId,
                ...stats,
                recordedBy: organizerId
            }
        );

    return saved.rows[0];
};

// =====================================================
// SAVE ENTIRE STAT SHEET
// =====================================================

exports.saveAllPlayerStats = async function (
    courtScheduleId,
    organizerId,
    players = []
) {

    if (!Array.isArray(players) || players.length === 0) {
        throw new Error("No player stat lines were sent.");
    }

    const client = await db.connect();

    try {

        await client.query("BEGIN");

        await assertGameOwnedByOrganizer(
            client,
            courtScheduleId,
            organizerId
        );

        const saved = [];

        for (const p of players) {

            const playerId = parseInt(
                p.player_id,
                10
            );

            if (!playerId) {
                throw new Error(
                    "Every stat line needs a player."
                );
            }

            const confirmed =
                await playerStatRepository.isConfirmedPlayer(
                    client,
                    courtScheduleId,
                    playerId
                );

            if (confirmed.rows.length === 0) {
                throw new Error(
                    "One of these players isn't confirmed for this game."
                );
            }

            const stats = normalizeStatLine({

                points: p.pts,

                reboundOffensive: p.oreb,

                reboundDefensive: p.dreb,

                assist: p.ast,

                steal: p.stl,

                block: p.blk,

                turnover: p.tov

            });

            const result =
                await playerStatRepository.insertPlayerStat(
                    client,
                    {

                        courtScheduleId,

                        playerId,

                        ...stats,

                        recordedBy: organizerId

                    }
                );

            saved.push(result.rows[0]);
        }

        await client.query("COMMIT");

        return saved;

    } catch (err) {

        await client.query("ROLLBACK");

        throw err;

    } finally {

        client.release();

    }
};