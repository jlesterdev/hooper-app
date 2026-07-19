const db = require('../../../db/db');

module.exports = async function addUniqueConstraints() {
    await db.query(`
        DO $$
        BEGIN
            IF NOT EXISTS (
                SELECT 1
                FROM pg_constraint
                WHERE conname = 'uq_region_code'
            ) THEN
                ALTER TABLE address_region
                ADD CONSTRAINT uq_region_code UNIQUE (region_code);
            END IF;

            IF NOT EXISTS (
                SELECT 1
                FROM pg_constraint
                WHERE conname = 'uq_province_code'
            ) THEN
                ALTER TABLE address_province
                ADD CONSTRAINT uq_province_code UNIQUE (province_code);
            END IF;

            IF NOT EXISTS (
                SELECT 1
                FROM pg_constraint
                WHERE conname = 'uq_city_code'
            ) THEN
                ALTER TABLE address_city
                ADD CONSTRAINT uq_city_code UNIQUE (city_code);
            END IF;

            IF NOT EXISTS (
                SELECT 1
                FROM pg_constraint
                WHERE conname = 'uq_brgy_code'
            ) THEN
                ALTER TABLE address_barangay
                ADD CONSTRAINT uq_brgy_code UNIQUE (brgy_code);
            END IF;
        END $$;
    `);
};