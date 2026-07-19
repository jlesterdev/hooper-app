const db = require('../../../db/db');

module.exports = async function addMapLinkColumn() {
    await db.query(`
        ALTER TABLE address
        DROP COLUMN IF EXISTS region_name,
        DROP COLUMN IF EXISTS province_name,
        DROP COLUMN IF EXISTS city_name,
        DROP COLUMN IF EXISTS barangay_name;
    `);
};