const db = require('../db/db');

module.exports = async function addBioColumn() {
    await db.query(`
        ALTER TABLE "user"
            ADD COLUMN IF NOT EXISTS bio TEXT
    `);
    console.log('Bio column added or already exists.');
};