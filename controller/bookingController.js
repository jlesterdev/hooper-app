const db = require("../db/db");
const { sendMail } = require("../config/mailer");
const { bookingConfirmationTemplate, paymentRejectedTemplate } = require("../utils/emailTemplates");
const asyncHandler = require("../utils/asyncHandler");

const REFERENCE_PATTERN = /^\d{13}$/;

// ================= CREATE BOOKING =================
exports.createBooking = asyncHandler(async (req, res) => {
    const { court, date, time, price, players } = req.body;

    const priceNum = Number(price);
    const playersNum = parseInt(players, 10);

    if (!court || !date || !time || !Number.isFinite(priceNum) || priceNum < 0 || !Number.isInteger(playersNum) || playersNum < 1) {
        return res.status(400).json({ message: "Missing or invalid booking details" });
    }

    const amountDue = priceNum * playersNum;

    const result = await db.query(
        `INSERT INTO "booking" (user_id, court_name, event_date, event_time, price_per_head, players, amount_due)
         VALUES ($1, $2, $3, $4, $5, $6, $7)
         RETURNING id`,
        [req.session.user.id, court, date, time, priceNum, playersNum, amountDue]
    );

    res.json({ bookingId: result.rows[0].id });
});

// ================= SUBMIT PAYMENT =================
exports.submitPayment = asyncHandler(async (req, res) => {
    const { id } = req.params;
    const { reference } = req.body;

    if (!REFERENCE_PATTERN.test(reference || "")) {
        return res.status(400).json({ message: "Reference number must be exactly 13 digits" });
    }

    const result = await db.query(`SELECT * FROM "booking" WHERE id = $1`, [id]);
    const booking = result.rows[0];

    if (!booking) return res.status(404).json({ message: "Booking not found" });
    if (Number(booking.user_id) !== req.session.user.id) {
        return res.status(403).json({ message: "This booking does not belong to you" });
    }
    if (booking.status !== "pending_payment") {
        return res.status(409).json({ message: "Payment has already been submitted for this booking" });
    }

    await db.query(
        `INSERT INTO "payment" (booking_id, reference_number, amount_claimed)
         VALUES ($1, $2, $3)`,
        [booking.id, reference, booking.amount_due]
    );

    await db.query(
        `UPDATE "booking" SET status = 'awaiting_verification', updated_at = now() WHERE id = $1`,
        [booking.id]
    );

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
        WHERE b.status = 'awaiting_verification'
        ORDER BY p.created_at ASC
    `);

    res.json({ pending: result.rows });
});

// ================= VERIFY PAYMENT (organizer) =================
exports.verifyPayment = asyncHandler(async (req, res) => {
    const { id } = req.params;

    const result = await db.query(`
        SELECT b.*, u.first_name, u.email
        FROM "booking" b
        JOIN "user" u ON u.id = b.user_id
        WHERE b.id = $1
    `, [id]);

    const booking = result.rows[0];
    if (!booking) return res.status(404).json({ message: "Booking not found" });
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
                players: booking.players,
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
        SELECT b.*, u.first_name, u.email
        FROM "booking" b
        JOIN "user" u ON u.id = b.user_id
        WHERE b.id = $1
    `, [id]);

    const booking = result.rows[0];
    if (!booking) return res.status(404).json({ message: "Booking not found" });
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
