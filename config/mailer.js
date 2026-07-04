const nodemailer = require("nodemailer");

const transporter = nodemailer.createTransport({
  service: "gmail",
  auth: {
    user: process.env.EMAIL_USER,
    pass: process.env.EMAIL_PASS,
  },
});

transporter.verify((err) => {
  if (err) console.error("Mailer config error:", err);
  else console.log("Mailer ready to send emails");
});

async function sendMail({ to, subject, html }) {
  return transporter.sendMail({
    from: `"CourtSide" <${process.env.EMAIL_USER}>`,
    to,
    subject,
    html,
  });
}

module.exports = { sendMail };