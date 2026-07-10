const db = require('../../../db/db');

module.exports = async function createCityTable() {
    await db.query(`
        CREATE TABLE IF NOT EXISTS "address_city" (
            city_code     VARCHAR(10) PRIMARY KEY,
            city_name     VARCHAR(100) NOT NULL,
            -- nullable: NCR cities sit directly under the region, no province
            province_code VARCHAR(10) REFERENCES address_province(province_code)
        )
    `);
};