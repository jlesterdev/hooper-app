const db = require('../db/db');

module.exports = async function createUserTable() {
    await db.query(`
        CREATE TABLE IF NOT EXISTS "user" (
            id SERIAL PRIMARY KEY,
            user_name TEXT NOT NULL,
            password TEXT NOT NULL,
            user_type INTEGER NOT NULL,
            is_active INTEGER DEFAULT 1,
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
            deleted_at TIMESTAMP

        )
    `);
    console.log('Table user created or already exists.');
};