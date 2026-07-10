const db = require('../../../db/db');

module.exports = async function createRegionTable() {
    await db.query(`
        CREATE TABLE IF NOT EXISTS "address_region" (
            region_code   VARCHAR(10) PRIMARY KEY,
            region_name   VARCHAR(100) NOT NULL
        )
    `);
};