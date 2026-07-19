const db = require('../../../db/db');

module.exports = async function addUserProfileMediaColumns() {
    await db.query(`
        ALTER TABLE "user"
        ADD COLUMN IF NOT EXISTS photo_url TEXT,
        ADD COLUMN IF NOT EXISTS cover_url TEXT;
    `);
};
