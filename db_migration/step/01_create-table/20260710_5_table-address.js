const db = require('../../../db/db');

module.exports = async function createAddressTable() {
    await db.query(`
        CREATE TABLE IF NOT EXISTS "address" (
            id             BIGSERIAL PRIMARY KEY,
            street_address VARCHAR(255) NOT NULL,

            region_code    VARCHAR(10) NOT NULL REFERENCES address_region(region_code),
            province_code  VARCHAR(10) REFERENCES address_province(province_code), -- nullable for NCR
            city_code      VARCHAR(10) NOT NULL REFERENCES address_city(city_code),
            barangay_code  VARCHAR(12) NOT NULL REFERENCES address_barangay(brgy_code),

            region_name    VARCHAR(100) NOT NULL,
            province_name  VARCHAR(100),
            city_name      VARCHAR(100) NOT NULL,
            barangay_name  VARCHAR(100) NOT NULL,

            zip_code       VARCHAR(10),
            country        VARCHAR(56) NOT NULL DEFAULT 'Philippines',

            created_at     TIMESTAMPTZ NOT NULL DEFAULT now()
        )
    `);
};