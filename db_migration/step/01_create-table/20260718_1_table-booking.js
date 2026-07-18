const db = require('../../../db/db');

module.exports = async function createBookingTable() {
    await db.query(`
        CREATE TABLE IF NOT EXISTS "booking" (
            id             BIGSERIAL PRIMARY KEY,
            user_id        BIGINT NOT NULL REFERENCES "user"(id) ON DELETE CASCADE,

            court_name     TEXT NOT NULL,
            event_date     TEXT NOT NULL,
            event_time     TEXT NOT NULL,

            price_per_head NUMERIC(10,2) NOT NULL CHECK (price_per_head >= 0),
            players        INT NOT NULL CHECK (players >= 1),
            amount_due     NUMERIC(10,2) NOT NULL CHECK (amount_due >= 0),

            status         TEXT NOT NULL DEFAULT 'pending_payment'
                           CHECK (status IN ('pending_payment','awaiting_verification','confirmed','rejected','cancelled')),

            created_at     TIMESTAMPTZ NOT NULL DEFAULT now(),
            updated_at     TIMESTAMPTZ
        )
    `);
};
