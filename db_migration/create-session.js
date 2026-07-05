const db = require('../db/db');

module.exports = async function createSessionTable() {
    await db.query(`
        CREATE TABLE IF NOT EXISTS "session" (
            sid    VARCHAR NOT NULL COLLATE "default",
            sess   JSON NOT NULL,
            expire TIMESTAMP(6) NOT NULL,
            CONSTRAINT session_pkey PRIMARY KEY (sid)
        )
    `);
    await db.query(`
        CREATE INDEX IF NOT EXISTS "IDX_session_expire" ON "session" ("expire")
    `);
    console.log('Session table created or already exists.');
};