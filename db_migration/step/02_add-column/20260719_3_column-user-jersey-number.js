const db = require('../../../db/db');

module.exports = async function addUserJerseyNumberColumn() {
    await db.query(`
        ALTER TABLE "user"
        ADD COLUMN IF NOT EXISTS jersey_number SMALLINT CHECK (jersey_number BETWEEN 0 AND 99);
    `);
};
