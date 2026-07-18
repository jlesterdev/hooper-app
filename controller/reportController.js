const db = require("../db/db");
const asyncHandler = require("../utils/asyncHandler");

const PENDING_STATUSES = ["pending_payment", "awaiting_verification"];

// ================= STATS =================
exports.getStats = asyncHandler(async (req, res) => {
    const result = await db.query(`
        SELECT
            (SELECT count(*) FROM "court_schedule" WHERE event_status = 1) AS total_games,
            (SELECT count(*) FROM "booking" WHERE status = 'confirmed') AS total_confirmed_bookings,
            (SELECT count(*) FROM "booking" WHERE status IN ('pending_payment', 'awaiting_verification')) AS total_pending_bookings,
            (SELECT count(DISTINCT user_id) FROM "booking" WHERE status = 'confirmed') AS total_players,
            (SELECT COALESCE(SUM(amount_due), 0) FROM "booking" WHERE status = 'confirmed') AS revenue_confirmed,
            (SELECT COALESCE(SUM(amount_due), 0) FROM "booking" WHERE status IN ('pending_payment', 'awaiting_verification')) AS revenue_pending
    `);

    const row = result.rows[0];
    res.json({
        totalGames: Number(row.total_games),
        totalConfirmedBookings: Number(row.total_confirmed_bookings),
        totalPendingBookings: Number(row.total_pending_bookings),
        totalPlayers: Number(row.total_players),
        revenueConfirmed: Number(row.revenue_confirmed),
        revenuePending: Number(row.revenue_pending),
    });
});

// ================= AMOUNT RECEIVABLE =================
exports.getReceivable = asyncHandler(async (req, res) => {
    const detailQuery = (statuses) => db.query(
        `SELECT b.id, b.court_name, b.event_date, b.event_time, b.players, b.amount_due, b.status, b.created_at,
                u.first_name, u.last_name, u.user_name
         FROM "booking" b
         JOIN "user" u ON u.id = b.user_id
         WHERE b.status = ANY($1)
         ORDER BY b.created_at DESC`,
        [statuses]
    );

    const [pendingResult, collectedResult] = await Promise.all([
        detailQuery(PENDING_STATUSES),
        detailQuery(["confirmed"]),
    ]);

    const sumAmount = (rows) => rows.reduce((sum, r) => sum + Number(r.amount_due), 0);

    res.json({
        pending: {
            total: sumAmount(pendingResult.rows),
            count: pendingResult.rows.length,
            bookings: pendingResult.rows,
        },
        collected: {
            total: sumAmount(collectedResult.rows),
            count: collectedResult.rows.length,
            bookings: collectedResult.rows,
        },
    });
});

// ================= EACH GAME (+ per-game leaderboard) =================
exports.getGamesReport = asyncHandler(async (req, res) => {
    const result = await db.query(`
        SELECT
            cs.id AS schedule_id,
            c.name AS court_name,
            to_char(cs.event_date, 'MM/DD/YYYY') AS date_display,
            to_char(cs.start_time, 'FMHH12:MI AM') || ' - ' || to_char(cs.end_time, 'FMHH12:MI AM') AS time_display,
            cs.max_players,
            cs.slots_remaining,
            COALESCE(agg.confirmed_count, 0)::int AS confirmed_count,
            COALESCE(agg.pending_count, 0)::int AS pending_count,
            COALESCE(agg.revenue_confirmed, 0) AS revenue_confirmed,
            COALESCE(agg.revenue_pending, 0) AS revenue_pending,
            COALESCE(agg.leaderboard, '[]'::json) AS leaderboard
        FROM "court_schedule" cs
        JOIN "court" c ON c.id = cs.court_id
        LEFT JOIN LATERAL (
            SELECT
                count(*) FILTER (WHERE b.status = 'confirmed') AS confirmed_count,
                count(*) FILTER (WHERE b.status IN ('pending_payment', 'awaiting_verification')) AS pending_count,
                COALESCE(SUM(b.amount_due) FILTER (WHERE b.status = 'confirmed'), 0) AS revenue_confirmed,
                COALESCE(SUM(b.amount_due) FILTER (WHERE b.status IN ('pending_payment', 'awaiting_verification')), 0) AS revenue_pending,
                json_agg(
                    json_build_object('name', u.first_name || ' ' || left(u.last_name, 1) || '.', 'players', b.players)
                    ORDER BY b.players DESC
                ) FILTER (WHERE b.status = 'confirmed') AS leaderboard
            FROM "booking" b
            JOIN "user" u ON u.id = b.user_id
            WHERE b.court_schedule_id = cs.id
        ) agg ON true
        ORDER BY cs.event_date DESC, cs.start_time DESC
    `);

    const games = result.rows.map(row => ({
        scheduleId: row.schedule_id,
        courtName: row.court_name,
        dateDisplay: row.date_display,
        timeDisplay: row.time_display,
        maxPlayers: row.max_players,
        slotsRemaining: row.slots_remaining,
        confirmedCount: row.confirmed_count,
        pendingCount: row.pending_count,
        revenueConfirmed: Number(row.revenue_confirmed),
        revenuePending: Number(row.revenue_pending),
        leaderboard: row.leaderboard,
    }));

    res.json({ games });
});
