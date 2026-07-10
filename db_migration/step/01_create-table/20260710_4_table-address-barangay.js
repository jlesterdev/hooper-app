const db = require('../../../db/db');

module.exports = async function createBarangayTable() {
    await db.query(`
        CREATE TABLE IF NOT EXISTS "address_barangay" (
            brgy_code   VARCHAR(12) PRIMARY KEY,
            brgy_name   VARCHAR(100) NOT NULL,
            city_code   VARCHAR(10) NOT NULL REFERENCES address_city(city_code)
        )
    `);
};