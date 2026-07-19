// ================= SHARED LAYOUT =================
function layout({ title, bodyHtml, footerNote }) {
  return `
    <div style="background:#f4f4f5;padding:32px 16px;font-family:'Segoe UI',Helvetica,Arial,sans-serif">
      <div style="max-width:480px;margin:0 auto;background:#ffffff;border-radius:10px;overflow:hidden;border:1px solid #eee">
        <div style="background:#111827;padding:20px 28px">
          <span style="color:#fff;font-size:18px;font-weight:700;letter-spacing:0.5px">HOOPER</span>
        </div>
        <div style="padding:28px">
          ${title ? `<h2 style="margin:0 0 12px;color:#111827;font-size:20px">${title}</h2>` : ""}
          ${bodyHtml}
        </div>
        <div style="background:#fafafa;padding:16px 28px;border-top:1px solid #eee">
          <p style="color:#9ca3af;font-size:12px;margin:0">${footerNote || "This is an automated message from Hooper. Please do not reply directly to this email."}</p>
        </div>
      </div>
    </div>`;
}

function detailsTable(rows) {
  return `
    <table style="width:100%;border-collapse:collapse;margin:16px 0">
      ${rows.map(([label, value]) => `
        <tr>
          <td style="padding:8px 0;color:#6b7280;font-size:14px;border-bottom:1px solid #f1f1f1">${label}</td>
          <td style="padding:8px 0;text-align:right;font-weight:600;color:#111827;font-size:14px;border-bottom:1px solid #f1f1f1">${value}</td>
        </tr>`).join("")}
    </table>`;
}

function calendarButton(calendarLink) {
  if (!calendarLink) return "";
  return `
    <div style="margin:20px 0 4px">
      <a href="${calendarLink}" style="background:#111827;color:#fff;padding:10px 16px;border-radius:6px;text-decoration:none;font-size:13px;font-weight:600;display:inline-block">
        Add to Google Calendar
      </a>
    </div>
    <p style="color:#9ca3af;font-size:12px;margin:4px 0 0">Add it to your calendar so you don't miss it.</p>`;
}

// ================= VERIFICATION EMAIL =================
function verificationEmailTemplate(name, link) {
  return layout({
    title: `Welcome to Hooper, ${name}!`,
    bodyHtml: `
      <p style="color:#374151;font-size:14px;line-height:1.6">Thanks for signing up. Please verify your email address to activate your account.</p>
      <a href="${link}" style="background:#f97316;color:#fff;padding:10px 18px;border-radius:6px;text-decoration:none;display:inline-block;font-weight:600;font-size:14px;margin-top:8px">
        Verify Email
      </a>
      <p style="color:#9ca3af;font-size:12px;margin-top:20px">If you didn't sign up for Hooper, you can safely ignore this email.</p>`,
  });
}

// ================= BOOKING CONFIRMED (payment verified) =================
function bookingConfirmationTemplate({ name, court, date, time, price, calendarLink }) {
  return layout({
    title: "Booking Confirmed",
    bodyHtml: `
      <p style="color:#374151;font-size:14px;line-height:1.6">Hi ${name}, your payment has been verified and your reservation is confirmed. See you on the court!</p>
      ${detailsTable([
        ["Court", court],
        ["Date", date],
        ["Time", time],
        ["Total", price],
      ])}
      ${calendarButton(calendarLink)}`,
  });
}

// ================= BOOKING RECEIVED (payment submitted, awaiting verification) =================
function bookingPendingTemplate({ name, court, date, time, price }) {
  return layout({
    title: "Booking Received",
    bodyHtml: `
      <p style="color:#374151;font-size:14px;line-height:1.6">Hi ${name}, we've received your booking and your GCash reference has been passed along to the court organizer for verification.</p>
      ${detailsTable([
        ["Court", court],
        ["Date", date],
        ["Time", time],
        ["Total", price],
      ])}
      <p style="color:#9ca3af;font-size:13px;margin-top:20px">You'll receive another email as soon as your payment is verified and your slot is confirmed.</p>`,
  });
}

// ================= PAYMENT SUBMITTED (organizer needs to verify) =================
function organizerPaymentSubmittedTemplate({ organizerName, playerName, court, date, time, price, reviewLink }) {
  return layout({
    title: "New Payment to Review",
    bodyHtml: `
      <p style="color:#374151;font-size:14px;line-height:1.6">Hi ${organizerName}, <strong>${playerName}</strong> just submitted a GCash reference for a booking on your court and it's waiting on your verification.</p>
      ${detailsTable([
        ["Court", court],
        ["Date", date],
        ["Time", time],
        ["Amount", price],
      ])}
      ${reviewLink ? `
        <div style="margin:20px 0 4px">
          <a href="${reviewLink}" style="background:#f97316;color:#fff;padding:10px 18px;border-radius:6px;text-decoration:none;font-weight:600;font-size:14px;display:inline-block">
            Review Payment
          </a>
        </div>` : ""}
      <p style="color:#9ca3af;font-size:13px;margin-top:20px">The slot is on hold until you verify or reject this payment.</p>`,
  });
}

// ================= PAYMENT REJECTED =================
function paymentRejectedTemplate(name, court, reason) {
  return layout({
    title: "Payment Not Verified",
    bodyHtml: `
      <p style="color:#374151;font-size:14px;line-height:1.6">Hi ${name}, we couldn't verify your payment for <strong>${court}</strong>.</p>
      ${reason ? `<p style="color:#6b7280;font-size:14px"><strong>Reason:</strong> ${reason}</p>` : ""}
      <p style="color:#374151;font-size:14px;line-height:1.6">Your reservation has not been confirmed and your slot has been released. Please contact support or try booking again.</p>`,
  });
}

module.exports = {
  verificationEmailTemplate,
  bookingConfirmationTemplate,
  bookingPendingTemplate,
  organizerPaymentSubmittedTemplate,
  paymentRejectedTemplate,
};
