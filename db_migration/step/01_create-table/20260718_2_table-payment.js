const db = require('../../../db/db');

module.exports = async function createPaymentTable() {
    await db.query(`
        CREATE TABLE IF NOT EXISTS "payment" (
            id                BIGSERIAL PRIMARY KEY,
            booking_id        BIGINT NOT NULL REFERENCES "booking"(id) ON DELETE CASCADE,

            method            TEXT NOT NULL DEFAULT 'gcash',
            reference_number  TEXT NOT NULL,
            amount_claimed    NUMERIC(10,2) NOT NULL,

            status            TEXT NOT NULL DEFAULT 'submitted'
                              CHECK (status IN ('submitted','verified','rejected')),

            verified_by       BIGINT REFERENCES "user"(id),
            verified_at       TIMESTAMPTZ,
            rejection_reason  TEXT,

            created_at        TIMESTAMPTZ NOT NULL DEFAULT now()
        )
    `);
};
