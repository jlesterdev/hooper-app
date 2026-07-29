const db = require('../../../db/db');

module.exports = async function addUniqueConstraints() {
    await db.query(`
        DO $$
        BEGIN
            IF NOT EXISTS (
                SELECT 1
                FROM pg_constraint
                WHERE conname = 'fk_player_stat_court_schedule'
            ) THEN
                ALTER TABLE player_stat
                ADD CONSTRAINT fk_player_stat_court_schedule
                FOREIGN KEY (court_schedule_id)
                REFERENCES court_schedule(id)
                ON DELETE CASCADE;
            END IF;

            IF NOT EXISTS (
                SELECT 1
                FROM pg_constraint
                WHERE conname = 'fk_player_stat_player_user'
            ) THEN
                ALTER TABLE player_stat
                ADD CONSTRAINT fk_player_stat_player_user
                FOREIGN KEY (player_id)
                REFERENCES "user"(id)
                ON DELETE CASCADE;
            END IF;

            IF NOT EXISTS (
                SELECT 1
                FROM pg_constraint
                WHERE conname = 'fk_player_stat_organizer_user'
            ) THEN
                ALTER TABLE player_stat
                ADD CONSTRAINT fk_player_stat_organizer_user
                FOREIGN KEY (recorded_by)
                REFERENCES "user"(id)
                ON DELETE SET NULL;
            END IF;
        END $$;
    `);
};