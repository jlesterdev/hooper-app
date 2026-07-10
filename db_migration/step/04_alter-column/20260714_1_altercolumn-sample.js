// const db = require('../../../db/db');

// module.exports = async function createRegionTable() {
//     await db.query(`
//         DO $$
//         BEGIN
//             IF EXISTS (
//                 SELECT 1 FROM information_schema.columns
//                 WHERE table_name = 'employees' AND column_name = 'phone_number'
//             ) AND NOT EXISTS (
//                 SELECT 1 FROM information_schema.columns
//                 WHERE table_name = 'employees' AND column_name = 'contact_number'
//             ) THEN
//                 ALTER TABLE employees RENAME COLUMN phone_number TO contact_number;
//             END IF;
//         END $$;
//     `);
// };