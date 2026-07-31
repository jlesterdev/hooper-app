// Builds an "Add to Google Calendar" link for a booking so players and
// organizers can drop the game straight onto their calendar as a reminder.
function pad(value) {
    return String(value).padStart(2, "0");
}

// `date` is a JS Date from a Postgres DATE column (parsed as UTC midnight);
// `time` is a Postgres TIME string like "18:30:00". We read the date back
// out with the UTC getters so the day doesn't shift, then stamp the local
// Manila time on top and let Google's `ctz` param handle the timezone.
function stamp(date, time) {
    const [hours, minutes, seconds = "00"] = time.split(":");
    const y = date.getUTCFullYear();
    const m = pad(date.getUTCMonth() + 1);
    const d = pad(date.getUTCDate());
    return `${y}${m}${d}T${pad(hours)}${pad(minutes)}${pad(seconds)}`;
}

function buildGoogleCalendarLink({ title, details, location, date, startTime, endTime }) {
    if (!date || !startTime || !endTime) return null;

    const params = new URLSearchParams({
        action: "TEMPLATE",
        text: title || "Courza Booking",
        dates: `${stamp(date, startTime)}/${stamp(date, endTime)}`,
        details: details || "",
        location: location || "",
        ctz: "Asia/Manila",
    });

    return `https://calendar.google.com/calendar/render?${params.toString()}`;
}

module.exports = { buildGoogleCalendarLink };
