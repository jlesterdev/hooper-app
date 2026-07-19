const db = require('../../../db/db');

// Courts can now be booked past capacity — the booking is created with
// status 'waitlisted' instead of being rejected outright.
module.exports = async function addWaitlistedBookingStatus() {
    await db.query(`
        ALTER TABLE "booking" DROP CONSTRAINT IF EXISTS booking_status_check;
        ALTER TABLE "booking" ADD CONSTRAINT booking_status_check
            CHECK (status IN ('pending_payment','awaiting_verification','confirmed','rejected','cancelled','waitlisted'));
    `);
};
