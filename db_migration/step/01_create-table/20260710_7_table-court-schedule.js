const db = require('../../../db/db');

module.exports = async function createCourtScheduleTable() {
    await db.query(`
        CREATE TABLE IF NOT EXISTS "court_schedule" (
            id                 BIGSERIAL PRIMARY KEY,
            court_id           BIGINT NOT NULL REFERENCES court(id) ON DELETE CASCADE,
            organizer_id       BIGINT NOT NULL REFERENCES "user"(id) ON DELETE CASCADE,
            
            event_date         DATE NOT NULL,
            start_time         TIME NOT NULL,
            end_time           TIME NOT NULL,
            
            price_per_head     NUMERIC(10,2) NOT NULL CHECK (price_per_head >= 0),
            max_players        INT NOT NULL CHECK (max_players >= 0),
            slots_remaining    INT NOT NULL CHECK (slots_remaining >= 0),
            
            event_status		 INT,
            cancelled_reason	 TEXT,
            cancelled_at       TIMESTAMPTZ,
            
            created_at         TIMESTAMPTZ NOT NULL DEFAULT now(),
            updated_at         TIMESTAMPTZ,
            
            CHECK (end_time > start_time)
        )
    `);
};