const db = require('../../../db/db');

module.exports = async function addMapLinkColumn() {
    await db.query(`
        ALTER TABLE court_schedule
        ADD COLUMN IF NOT EXISTS map_link TEXT;
    `);
};