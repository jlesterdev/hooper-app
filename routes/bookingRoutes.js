const express = require("express");
const router = express.Router();
const { sendMail } = require("../config/mailer");
const { bookingConfirmationTemplate } = require("../utils/emailTemplates");
const db = require("../db/database");
const authMiddleware = require("../middleware/authMiddleware"); // adjust path to match your project

router.post("/send-confirmation", authMiddleware, (req, res) => {
  const { name, court, date, time, price, players, ref } = req.body;

  db.get(
    "SELECT email FROM user WHERE user_name = ?",
    [req.user.username],
    async (err, row) => {
      if (err) return res.status(500).json({ success: false, error: "Database error" });
      if (!row || !row.email) return res.status(400).json({ success: false, error: "No email on file for this user" });

      try {
        await sendMail({
          to: row.email,
          subject: `Booking Confirmed - ${court}`,
          html: bookingConfirmationTemplate({ name, court, date, time, price, players }),
        });
        res.json({ success: true });
      } catch (mailErr) {
        console.error(mailErr);
        res.status(500).json({ success: false, error: "Failed to send email" });
      }
    }
  );
});

module.exports = router;