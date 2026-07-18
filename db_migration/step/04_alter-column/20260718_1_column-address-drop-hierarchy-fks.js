const db = require('../../../db/db');

// The address_region/province/city/barangay lookup tables are never seeded —
// the frontend sources region/province/city/barangay codes from an external
// PH address library at request time, not from a local mirror table. Keeping
// these FKs meant every real address insert failed with a constraint violation.
module.exports = async function dropAddressHierarchyForeignKeys() {
    await db.query(`
        ALTER TABLE "address" DROP CONSTRAINT IF EXISTS address_region_code_fkey;
        ALTER TABLE "address" DROP CONSTRAINT IF EXISTS address_province_code_fkey;
        ALTER TABLE "address" DROP CONSTRAINT IF EXISTS address_city_code_fkey;
        ALTER TABLE "address" DROP CONSTRAINT IF EXISTS address_barangay_code_fkey;
    `);
};
