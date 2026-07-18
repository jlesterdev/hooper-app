const express = require("express");
const router = express.Router();
const { sendMail } = require("../config/mailer");
const { bookingConfirmationTemplate } = require("../utils/emailTemplates");
const db = require("../db/db");
const requireAuth = require("../middleware/requireAuth");
const asyncHandler = require("../utils/asyncHandler");

router.post("/send-confirmation", requireAuth, asyncHandler(async (req, res) => {
  const { name, court, date, time, price, players, ref } = req.body;

  const result = await db.query(
    `SELECT email FROM "user" WHERE user_name = $1`,
    [req.session.user.username]
  );

  const user = result.rows[0];
  if (!user || !user.email) {
    return res.status(400).json({ success: false, error: "No email on file for this user" });
  }

  await sendMail({
    to: user.email,
    subject: `Booking Confirmed - ${court}`,
    html: bookingConfirmationTemplate({ name, court, date, time, price, players }),
  });
  res.json({ success: true });
}));

module.exports = router;