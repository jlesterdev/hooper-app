const db = require('../../../db/db');

module.exports = async function addMapLinkColumn() {
    await db.query(`
        ALTER TABLE address
        ADD COLUMN IF NOT EXISTS map_link TEXT;
    `);
};