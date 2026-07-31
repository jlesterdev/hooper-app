const db = require('../../../db/db');

module.exports = async function createPaymentTable() {
    await db.query(`
        CREATE TABLE IF NOT EXISTS player_stat (
            id                  BIGSERIAL PRIMARY KEY,
            player_id           BIGINT NOT NULL REFERENCES "user"(id),
            court_schedule_id   BIGINT NOT NULL REFERENCES court_schedule(id),
            points              INT NOT NULL DEFAULT 0,
            rebound_offensive   INT NOT NULL DEFAULT 0,
            rebound_defensive   INT NOT NULL DEFAULT 0,
            assist              INT NOT NULL DEFAULT 0,
            steal               INT NOT NULL DEFAULT 0,
            block               INT NOT NULL DEFAULT 0,
            turnover            INT NOT NULL DEFAULT 0,
            recorded_by         BIGINT NOT NULL REFERENCES "user"(id),
            created_at          TIMESTAMPTZ NOT NULL DEFAULT now(),

            CONSTRAINT uq_player_schedule UNIQUE(player_id, court_schedule_id)
        );
    `);
};