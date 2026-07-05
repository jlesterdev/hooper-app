const db = require('../db/db');

module.exports = async function createUserTable() {
    await db.query(`
        CREATE TABLE IF NOT EXISTS "user" (
            id              SERIAL PRIMARY KEY,

            -- basic info (from registration form)
            first_name      TEXT NOT NULL,
            middle_name     TEXT,
            last_name       TEXT NOT NULL,
            birthdate       DATE NOT NULL,
            gender          TEXT NOT NULL,
            email           TEXT NOT NULL UNIQUE,
            mobile          TEXT NOT NULL,

            -- credentials (used by authController.login)
            user_name       TEXT NOT NULL UNIQUE,
            password        TEXT NOT NULL,
            user_type       INTEGER NOT NULL,

            -- email verification (used by authController.verifyEmail)
            verified        BOOLEAN DEFAULT false,
            verify_token    TEXT,
            verify_expires  TIMESTAMP,

            -- existing account status fields
            is_active       INTEGER DEFAULT 1,
            created_at      TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
            deleted_at      TIMESTAMP
        )
    `);
    console.log('Table user created or already exists.');
};