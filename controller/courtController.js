const db = require("../db/db");
const asyncHandler = require("../utils/asyncHandler");

function buildAddress(row) {
    return [
        row.street_address,
        row.barangay_name ? `Brgy. ${row.barangay_name}` : null,
        row.city_name,
        row.province_name,
        row.zip_code,
        row.country,
    ].filter(Boolean).join(", ");
}

// ================= LIST COURTS =================
// Public — anonymous visitors can browse the dashboard; "my booking" status
// just stays null for them since there's no session user to match against.
exports.listCourts = asyncHandler(async (req, res) => {
    const userId = req.session?.user?.id || null;

    const result = await db.query(`
        SELECT
            cs.id AS schedule_id,
            c.name AS court_name,
            c.photo_url,
            a.street_address,
            COALESCE(br.brgy_name, a.barangay_code) AS barangay_name,
            COALESCE(ci.city_name, a.city_code) AS city_name,
            COALESCE(pr.province_name, a.province_code) AS province_name,
            a.zip_code, a.country,
            to_char(cs.event_date, 'MM/DD/YYYY') AS date_display,
            to_char(cs.start_time, 'FMHH12:MI AM') || ' - ' || to_char(cs.end_time, 'FMHH12:MI AM') AS time_display,
            cs.price_per_head,
            cs.max_players,
            cs.slots_remaining,
            COALESCE(pl.confirmed_names, ARRAY[]::text[]) AS confirmed_players,
            COALESCE(pl.confirmed_count, 0)::int AS confirmed_count,
            COALESCE(pl.pending_count, 0)::int AS pending_count,
            COALESCE(pl.waitlist_count, 0)::int AS waitlist_count,
            mine.status AS my_booking_status
        FROM "court_schedule" cs
        JOIN "court" c ON c.id = cs.court_id
        JOIN "address" a ON a.id = c.address_id
        LEFT JOIN "address_barangay" br ON br.brgy_code = a.barangay_code
        LEFT JOIN "address_city" ci ON ci.city_code = a.city_code
        LEFT JOIN "address_province" pr ON pr.province_code = a.province_code
        LEFT JOIN LATERAL (
            SELECT
                array_agg(DISTINCT (u.first_name || ' ' || left(u.last_name, 1) || '.')) FILTER (WHERE b.status = 'confirmed') AS confirmed_names,
                count(*) FILTER (WHERE b.status = 'confirmed') AS confirmed_count,
                count(*) FILTER (WHERE b.status = 'awaiting_verification') AS pending_count,
                count(*) FILTER (WHERE b.status = 'waitlisted') AS waitlist_count
            FROM "booking" b
            JOIN "user" u ON u.id = b.user_id
            WHERE b.court_schedule_id = cs.id
        ) pl ON true
        LEFT JOIN LATERAL (
            SELECT status FROM "booking"
            WHERE court_schedule_id = cs.id AND user_id = $1
              AND status IN ('pending_payment', 'awaiting_verification', 'confirmed', 'waitlisted')
            LIMIT 1
        ) mine ON true
        WHERE cs.event_status = 1
        ORDER BY cs.created_at DESC
    `, [userId]);

    const courts = result.rows.map(row => ({
        scheduleId: row.schedule_id,
        name: row.court_name,
        address: buildAddress(row),
        photo: row.photo_url,
        dateDisplay: row.date_display,
        timeDisplay: row.time_display,
        price: Number(row.price_per_head),
        maxPlayers: row.max_players,
        slotsRemaining: row.slots_remaining,
        status: row.slots_remaining > 0 ? "available" : "full",
        confirmedPlayers: row.confirmed_players,
        confirmedCount: row.confirmed_count,
        pendingCount: row.pending_count,
        waitlistCount: row.waitlist_count,
        myBookingStatus: row.my_booking_status,
    }));

    res.json({ courts });
});

// ================= MVP SPOTLIGHT =================
// Every booking is now exactly one player, so "biggest squad brought" no
// longer means anything — instead, the MVP is the most active player:
// whoever has the most confirmed bookings (games played) overall.
exports.getRecentMvp = asyncHandler(async (req, res) => {
    const result = await db.query(`
        SELECT u.first_name, u.last_name, count(*) AS games_count
        FROM "booking" b
        JOIN "user" u ON u.id = b.user_id
        WHERE b.status = 'confirmed'
        GROUP BY u.id, u.first_name, u.last_name
        ORDER BY games_count DESC
        LIMIT 1
    `);

    const row = result.rows[0];
    if (!row) return res.json({ mvp: null });

    res.json({
        mvp: {
            name: `${row.first_name} ${row.last_name?.[0] || ''}.`,
            gamesCount: Number(row.games_count),
        },
    });
});

// ================= CREATE COURT (organizer) =================
exports.createCourt = asyncHandler(async (req, res) => {
    const {
        name, street,
        regionCode,
        provinceCode,
        cityCode,
        barangayCode,
        zip, country,
        date, timeStart, timeEnd,
        price, maxPlayers, photo,
    } = req.body;

    const priceNum = Number(price);
    const maxPlayersNum = parseInt(maxPlayers, 10);

    if (!name || !street || !regionCode || !cityCode || !barangayCode ||
        !date || !timeStart || !timeEnd ||
        !Number.isFinite(priceNum) || !Number.isInteger(maxPlayersNum)) {
        return res.status(400).json({ message: "Please fill in every field, including the full address." });
    }
    if (priceNum < 0) {
        return res.status(400).json({ message: "Price per head can't be negative." });
    }
    if (maxPlayersNum < 2) {
        return res.status(400).json({ message: "Max players should be at least 2." });
    }

    const addressResult = await db.query(
        `INSERT INTO "address"
            (street_address, region_code, province_code, city_code, barangay_code, zip_code, country)
         VALUES ($1, $2, $3, $4, $5, $6, $7)
         RETURNING id`,
        [
            street, regionCode, provinceCode || null, cityCode, barangayCode,
            zip || null, country || "Philippines",
        ]
    );
    const addressId = addressResult.rows[0].id;

    const courtResult = await db.query(
        `INSERT INTO "court" (name, address_id, photo_url) VALUES ($1, $2, $3) RETURNING id`,
        [name, addressId, photo || null]
    );
    const courtId = courtResult.rows[0].id;

    const scheduleResult = await db.query(
        `INSERT INTO "court_schedule"
            (court_id, organizer_id, event_date, start_time, end_time, price_per_head, max_players, slots_remaining, event_status)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $7, 1)
         RETURNING id`,
        [courtId, req.session.user.id, date, timeStart, timeEnd, priceNum, maxPlayersNum]
    );

    res.json({ scheduleId: scheduleResult.rows[0].id, message: "Court listed" });
});
