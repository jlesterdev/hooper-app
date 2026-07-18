function verificationEmailTemplate(name, link) {
  return `
    <div style="font-family:sans-serif;max-width:480px;margin:auto">
      <h2>Welcome to Hooper, ${name}!</h2>
      <p>Please verify your email to activate your account.</p>
      <a href="${link}" style="background:#f97316;color:#fff;padding:10px 18px;border-radius:6px;text-decoration:none;display:inline-block">
        Verify Email
      </a>
      <p style="color:#888;font-size:12px;margin-top:16px">If you didn't sign up for Hooper, ignore this email.</p>
    </div>`;
}

function bookingConfirmationTemplate({ name, court, date, time, price, players }) {
  return `
    <div style="font-family:sans-serif;max-width:480px;margin:auto">
      <h2>Booking Confirmed 🏀</h2>
      <p>Hi ${name}, your reservation is set.</p>
      <table style="width:100%;border-collapse:collapse;margin-top:12px">
        <tr><td style="padding:6px 0;color:#888">Court</td><td style="text-align:right;font-weight:600">${court}</td></tr>
        <tr><td style="padding:6px 0;color:#888">Date</td><td style="text-align:right">${date}</td></tr>
        <tr><td style="padding:6px 0;color:#888">Time</td><td style="text-align:right">${time}</td></tr>
        <tr><td style="padding:6px 0;color:#888">Players</td><td style="text-align:right">${players}</td></tr>
        <tr><td style="padding:6px 0;color:#888">Total</td><td style="text-align:right;font-weight:700">${price}</td></tr>
      </table>
    </div>`;
}

function paymentRejectedTemplate(name, court, reason) {
  return `
    <div style="font-family:sans-serif;max-width:480px;margin:auto">
      <h2>Payment Not Verified</h2>
      <p>Hi ${name}, we couldn't verify your payment for <strong>${court}</strong>.</p>
      ${reason ? `<p style="color:#888">Reason: ${reason}</p>` : ''}
      <p>Your reservation has not been confirmed. Please contact support or try booking again.</p>
    </div>`;
}

module.exports = { verificationEmailTemplate, bookingConfirmationTemplate, paymentRejectedTemplate };