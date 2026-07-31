const db = require("../db/db");
const { sendMail } = require("../config/mailer");
const {
    bookingConfirmationTemplate,
    bookingPendingTemplate,
    organizerPaymentSubmittedTemplate,
    paymentRejectedTemplate,
} = require("../utils/emailTemplates");
const { buildGoogleCalendarLink } = require("../utils/googleCalendar");
const asyncHandler = require("../utils/asyncHandler");

const REFERENCE_PATTERN = /^\d{13}$/;

const ACTIVE_BOOKING_STATUSES = ['pending_payment', 'awaiting_verification', 'confirmed', 'waitlisted'];

// ================= MY BOOKINGS (player profile) =================
exports.getMyBookings = asyncHandler(async (req, res) => {
    const result = await db.query(
        `SELECT id, court_name, event_date, event_time, amount_due, status, created_at
         FROM "booking"
         WHERE user_id = $1 AND status <> 'rejected' AND status <> 'cancelled'
         ORDER BY created_at DESC
         LIMIT 10`,
        [req.session.user.id]
    );

    const statsResult = await db.query(
        `SELECT
            count(*) FILTER (WHERE status = 'confirmed') AS games_played,
            count(*) FILTER (WHERE status IN ('pending_payment', 'awaiting_verification', 'confirmed')) AS active_count,
            count(*) FILTER (WHERE status = 'waitlisted') AS waitlisted_count
         FROM "booking"
         WHERE user_id = $1`,
        [req.session.user.id]
    );
    const stats = statsResult.rows[0];

    res.json({
        bookings: result.rows,
        stats: {
            gamesPlayed: Number(stats.games_played),
            active: Number(stats.active_count),
            waitlisted: Number(stats.waitlisted_count),
        },
    });
});

// ================= CREATE BOOKING =================
// Every booking is exactly one player (the logged-in account) — no group
// bookings on someone else's behalf. Each player books their own slot.
exports.createBooking = asyncHandler(async (req, res) => {
    const { courtScheduleId } = req.body;
    const scheduleId = parseInt(courtScheduleId, 10);

    if (!Number.isInteger(scheduleId)) {
        return res.status(400).json({ message: "Missing or invalid booking details" });
    }

    // One booking per player per court — no double-booking the same slot
    const existing = await db.query(
        `SELECT id FROM "booking"
         WHERE user_id = $1 AND court_schedule_id = $2 AND status = ANY($3)`,
        [req.session.user.id, scheduleId, ACTIVE_BOOKING_STATUSES]
    );
    if (existing.rows[0]) {
        return res.status(409).json({ message: "You already have a booking for this court" });
    }

    // Atomically reserve one slot — a 0-row result means the court is full (or an unknown/closed schedule)
    const reserveResult = await db.query(
        `UPDATE "court_schedule"
         SET slots_remaining = slots_remaining - 1, updated_at = now()
         WHERE id = $1 AND event_status = 1 AND slots_remaining >= 1
         RETURNING id, court_id, price_per_head,
                   to_char(event_date, 'MM/DD/YYYY') AS date_display,
                   to_char(start_time, 'FMHH12:MI AM') || ' - ' || to_char(end_time, 'FMHH12:MI AM') AS time_display`,
        [scheduleId]
    );

    let schedule = reserveResult.rows[0];
    let waitlisted = false;

    if (!schedule) {
        // No slot to reserve — figure out whether that's because the court is
        // full (join the waitlist) or the schedule doesn't exist / is closed.
        const scheduleCheck = await db.query(
            `SELECT id, court_id, price_per_head,
                    to_char(event_date, 'MM/DD/YYYY') AS date_display,
                    to_char(start_time, 'FMHH12:MI AM') || ' - ' || to_char(end_time, 'FMHH12:MI AM') AS time_display
             FROM "court_schedule" WHERE id = $1 AND event_status = 1`,
            [scheduleId]
        );
        schedule = scheduleCheck.rows[0];
        if (!schedule) {
            return res.status(409).json({ message: "This court is no longer available" });
        }
        waitlisted = true;
    }

    const courtResult = await db.query(`SELECT name FROM "court" WHERE id = $1`, [schedule.court_id]);
    const courtName = courtResult.rows[0]?.name || "Court";
    const amountDue = Number(schedule.price_per_head);

    const bookingResult = await db.query(
        `INSERT INTO "booking"
            (user_id, court_schedule_id, court_name, event_date, event_time, price_per_head, players, amount_due, status)
         VALUES ($1, $2, $3, $4, $5, $6, 1, $7, $8)
         RETURNING id`,
        [
            req.session.user.id, schedule.id, courtName, schedule.date_display, schedule.time_display,
            schedule.price_per_head, amountDue, waitlisted ? "waitlisted" : "pending_payment",
        ]
    );

    res.json({ bookingId: bookingResult.rows[0].id, waitlisted });
});

// ================= SUBMIT PAYMENT =================
exports.submitPayment = asyncHandler(async (req, res) => {
    const { id } = req.params;
    const { reference } = req.body;

    if (!REFERENCE_PATTERN.test(reference || "")) {
        return res.status(400).json({ message: "Reference number must be exactly 13 digits" });
    }

    const result = await db.query(`
        SELECT b.*, u.first_name, u.email,
               ou.first_name AS organizer_first_name, ou.email AS organizer_email
        FROM "booking" b
        JOIN "user" u ON u.id = b.user_id
        LEFT JOIN "court_schedule" cs ON cs.id = b.court_schedule_id
        LEFT JOIN "user" ou ON ou.id = cs.organizer_id
        WHERE b.id = $1
    `, [id]);
    const booking = result.rows[0];

    if (!booking) return res.status(404).json({ message: "Booking not found" });
    if (Number(booking.user_id) !== req.session.user.id) {
        return res.status(403).json({ message: "This booking does not belong to you" });
    }
    if (booking.status !== "pending_payment") {
        return res.status(409).json({ message: "Payment has already been submitted for this booking" });
    }

    try {
        await db.query(
            `INSERT INTO "payment" (booking_id, reference_number, amount_claimed)
             VALUES ($1, $2, $3)`,
            [booking.id, reference, booking.amount_due]
        );
    } catch (err) {
        if (err.code === "23505") {
            return res.status(409).json({ message: "This reference number has already been used for another booking" });
        }
        throw err;
    }

    await db.query(
        `UPDATE "booking" SET status = 'awaiting_verification', updated_at = now() WHERE id = $1`,
        [booking.id]
    );

    const price = `₱${Number(booking.amount_due).toFixed(2)}`;

    try {
        await sendMail({
            to: booking.email,
            subject: `Booking Received - ${booking.court_name}`,
            html: bookingPendingTemplate({
                name: booking.first_name,
                court: booking.court_name,
                date: booking.event_date,
                time: booking.event_time,
                price,
            }),
        });
    } catch (mailErr) {
        console.error("Failed to send booking-received email:", mailErr.message);
    }

    if (booking.organizer_email) {
        try {
            await sendMail({
                to: booking.organizer_email,
                subject: `New Payment to Review - ${booking.court_name}`,
                html: organizerPaymentSubmittedTemplate({
                    organizerName: booking.organizer_first_name,
                    playerName: booking.first_name,
                    court: booking.court_name,
                    date: booking.event_date,
                    time: booking.event_time,
                    price,
                    reviewLink: `${process.env.APP_URL}/organizer/payments.html`,
                }),
            });
        } catch (mailErr) {
            console.error("Failed to send organizer payment-review email:", mailErr.message);
        }
    }

    res.json({ message: "Payment submitted — awaiting confirmation" });
});

// ================= LIST PENDING PAYMENTS (organizer) =================
exports.listPendingPayments = asyncHandler(async (req, res) => {
    const result = await db.query(`
        SELECT b.id AS booking_id, b.court_name, b.event_date, b.event_time, b.players, b.amount_due,
               p.id AS payment_id, p.reference_number, p.created_at AS submitted_at,
               u.first_name, u.last_name, u.user_name
        FROM "booking" b
        JOIN "payment" p ON p.booking_id = b.id AND p.status = 'submitted'
        JOIN "user" u ON u.id = b.user_id
        JOIN "court_schedule" cs ON cs.id = b.court_schedule_id
        WHERE b.status = 'awaiting_verification' AND cs.organizer_id = $1
        ORDER BY p.created_at ASC
    `, [req.session.user.id]);

    res.json({ pending: result.rows });
});

// ================= VERIFY PAYMENT (organizer) =================
exports.verifyPayment = asyncHandler(async (req, res) => {
    const { id } = req.params;

    const result = await db.query(`
        SELECT b.*, u.first_name, u.email,
               cs.organizer_id, cs.event_date AS raw_event_date, cs.start_time AS raw_start_time, cs.end_time AS raw_end_time
        FROM "booking" b
        JOIN "user" u ON u.id = b.user_id
        LEFT JOIN "court_schedule" cs ON cs.id = b.court_schedule_id
        WHERE b.id = $1
    `, [id]);

    const booking = result.rows[0];
    if (!booking) return res.status(404).json({ message: "Booking not found" });
    if (Number(booking.organizer_id) !== req.session.user.id) {
        return res.status(403).json({ message: "This booking is not on one of your courts" });
    }
    if (booking.status !== "awaiting_verification") {
        return res.status(409).json({ message: "This booking is not awaiting verification" });
    }

    await db.query(
        `UPDATE "payment" SET status = 'verified', verified_by = $1, verified_at = now()
         WHERE booking_id = $2 AND status = 'submitted'`,
        [req.session.user.id, booking.id]
    );

    await db.query(
        `UPDATE "booking" SET status = 'confirmed', updated_at = now() WHERE id = $1`,
        [booking.id]
    );

    const calendarLink = buildGoogleCalendarLink({
        title: `Courza: ${booking.court_name}`,
        details: "Booking made through Courza.",
        location: booking.court_name,
        date: booking.raw_event_date,
        startTime: booking.raw_start_time,
        endTime: booking.raw_end_time,
    });

    try {
        await sendMail({
            to: booking.email,
            subject: `Booking Confirmed - ${booking.court_name}`,
            html: bookingConfirmationTemplate({
                name: booking.first_name,
                court: booking.court_name,
                date: booking.event_date,
                time: booking.event_time,
                price: `₱${Number(booking.amount_due).toFixed(2)}`,
                calendarLink,
            }),
        });
    } catch (mailErr) {
        console.error("Failed to send booking confirmation email:", mailErr.message);
    }

    res.json({ message: "Payment verified, booking confirmed" });
});

// ================= REJECT PAYMENT (organizer) =================
exports.rejectPayment = asyncHandler(async (req, res) => {
    const { id } = req.params;
    const { reason } = req.body;

    const result = await db.query(`
        SELECT b.*, u.first_name, u.email, cs.organizer_id
        FROM "booking" b
        JOIN "user" u ON u.id = b.user_id
        LEFT JOIN "court_schedule" cs ON cs.id = b.court_schedule_id
        WHERE b.id = $1
    `, [id]);

    const booking = result.rows[0];
    if (!booking) return res.status(404).json({ message: "Booking not found" });
    if (Number(booking.organizer_id) !== req.session.user.id) {
        return res.status(403).json({ message: "This booking is not on one of your courts" });
    }
    if (booking.status !== "awaiting_verification") {
        return res.status(409).json({ message: "This booking is not awaiting verification" });
    }

    await db.query(
        `UPDATE "payment" SET status = 'rejected', verified_by = $1, verified_at = now(), rejection_reason = $2
         WHERE booking_id = $3 AND status = 'submitted'`,
        [req.session.user.id, reason || null, booking.id]
    );

    await db.query(
        `UPDATE "booking" SET status = 'rejected', updated_at = now() WHERE id = $1`,
        [booking.id]
    );

    if (booking.court_schedule_id) {
        await db.query(
            `UPDATE "court_schedule" SET slots_remaining = slots_remaining + $1, updated_at = now() WHERE id = $2`,
            [booking.players, booking.court_schedule_id]
        );
    }

    try {
        await sendMail({
            to: booking.email,
            subject: `Payment Not Verified - ${booking.court_name}`,
            html: paymentRejectedTemplate(booking.first_name, booking.court_name, reason),
        });
    } catch (mailErr) {
        console.error("Failed to send payment rejection email:", mailErr.message);
    }

    res.json({ message: "Payment rejected" });
});
