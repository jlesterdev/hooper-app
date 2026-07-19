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
    const userId = req.session?.user?.id || null;

    const result = await db.query(
        `SELECT
            cs.id AS schedule_id,
            c.name,
            c.photo_url,
            to_char(cs.event_date, 'MM/DD/YYYY') AS date_display,
            to_char(cs.start_time, 'FMHH12:MI AM') || ' - ' || to_char(cs.end_time, 'FMHH12:MI AM') AS time_display,
            cs.price_per_head,
            cs.max_players,
            cs.slots_remaining,
            a.street_address, a.zip_code, a.country,
            ar.region_name, ap.province_name, ac.city_name, ab.brgy_name,
            COALESCE(bc.confirmed_count, 0) AS confirmed_count,
            COALESCE(bc.confirmed_names, '{}') AS confirmed_names,
            COALESCE(bc.pending_count, 0) AS pending_count,
            COALESCE(bc.waitlist_count, 0) AS waitlist_count,
            mine.status AS my_booking_status
         FROM "court_schedule" cs
         JOIN "court" c ON c.id = cs.court_id
         JOIN "address" a ON a.id = c.address_id
         LEFT JOIN "address_region" ar ON ar.region_code = a.region_code
         LEFT JOIN "address_province" ap ON ap.province_code = a.province_code
         LEFT JOIN "address_city" ac ON ac.city_code = a.city_code
         LEFT JOIN "address_barangay" ab ON ab.brgy_code = a.barangay_code
         LEFT JOIN LATERAL (
            SELECT
                count(*) FILTER (WHERE b.status = 'confirmed') AS confirmed_count,
                array_agg(u.first_name || ' ' || u.last_name) FILTER (WHERE b.status = 'confirmed') AS confirmed_names,
                count(*) FILTER (WHERE b.status IN ('pending_payment', 'awaiting_verification')) AS pending_count,
                count(*) FILTER (WHERE b.status = 'waitlisted') AS waitlist_count
            FROM "booking" b
            JOIN "user" u ON u.id = b.user_id
            WHERE b.court_schedule_id = cs.id
         ) bc ON true
         LEFT JOIN LATERAL (
            SELECT status FROM "booking"
            WHERE court_schedule_id = cs.id AND user_id = $1 AND status NOT IN ('rejected', 'cancelled')
            ORDER BY created_at DESC LIMIT 1
         ) mine ON true
         WHERE cs.event_status = 1
         ORDER BY cs.event_date ASC, cs.start_time ASC`,
        [userId]
    );

    const courts = result.rows.map(row => ({
        scheduleId: row.schedule_id,
        name: row.name,
        photo: row.photo_url,
        address: [
            row.street_address,
            row.brgy_name ? `Brgy. ${row.brgy_name}` : null,
            row.city_name,
            row.province_name,
            row.zip_code,
            row.country,
        ].filter(Boolean).join(", "),
        dateDisplay: row.date_display,
        timeDisplay: row.time_display,
        price: Number(row.price_per_head),
        maxPlayers: row.max_players,
        slotsRemaining: row.slots_remaining,
        status: row.slots_remaining <= 0 ? "full" : "available",
        myBookingStatus: row.my_booking_status,
        confirmedCount: Number(row.confirmed_count),
        confirmedPlayers: row.confirmed_names || [],
        pendingCount: Number(row.pending_count),
        waitlistCount: Number(row.waitlist_count),
    }));

    res.json({ courts });
});

// ================= MVP SPOTLIGHT (most active confirmed player) =================
exports.getMvp = asyncHandler(async (req, res) => {
    const result = await db.query(
        `SELECT u.first_name, u.last_name, count(*) AS games_count
         FROM "booking" b
         JOIN "user" u ON u.id = b.user_id
         WHERE b.status = 'confirmed'
         GROUP BY u.id, u.first_name, u.last_name
         ORDER BY games_count DESC
         LIMIT 1`
    );

    const row = result.rows[0];
    const mvp = row
        ? { name: `${row.first_name} ${row.last_name}`, gamesCount: Number(row.games_count) }
        : null;

    res.json({ mvp });
});