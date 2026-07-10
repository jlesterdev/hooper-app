const db = require('../../../db/db');

module.exports = async function createCourtTable() {
    await db.query(`
        CREATE TABLE IF NOT EXISTS "court" (
            id             BIGSERIAL PRIMARY KEY,
            name           VARCHAR(150) NOT NULL,
            address_id     BIGINT NOT NULL REFERENCES address(id),
            photo_url      TEXT,
            created_at     TIMESTAMPTZ NOT NULL DEFAULT now()
        )
    `);
};