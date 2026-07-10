const db = require('../../../db/db');

module.exports = async function createProvinceTable() {
    await db.query(`
        CREATE TABLE IF NOT EXISTS "address_province" (
            province_code VARCHAR(10) PRIMARY KEY,
            province_name VARCHAR(100) NOT NULL,
            region_code   VARCHAR(10) NOT NULL REFERENCES address_region(region_code)
        )
    `);
};