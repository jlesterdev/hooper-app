const db = require('../../../db/db');

module.exports = async function addUserTermsAcceptedColumn() {
    await db.query(`
        ALTER TABLE "user"
        ADD COLUMN IF NOT EXISTS terms_accepted_at TIMESTAMPTZ;
    `);
};
