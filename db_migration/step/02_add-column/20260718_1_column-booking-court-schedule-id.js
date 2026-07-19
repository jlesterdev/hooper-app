const db = require('../../../db/db');

module.exports = async function addBookingCourtScheduleIdColumn() {
    await db.query(`
        ALTER TABLE "booking"
        ADD COLUMN IF NOT EXISTS court_schedule_id BIGINT REFERENCES court_schedule(id);
    `);
};
