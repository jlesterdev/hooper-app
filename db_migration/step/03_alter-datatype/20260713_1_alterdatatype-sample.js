// const db = require('../../../db/db');

// module.exports = async function createRegionTable() {
//     await db.query(`
//         DO $$
//         BEGIN
//             IF EXISTS (
//                 SELECT 1 FROM information_schema.columns
//                 WHERE table_name = 'employees' AND column_name = 'salary'
//                 AND data_type <> 'numeric'
//             ) THEN
//                 ALTER TABLE employees
//                 ALTER COLUMN salary TYPE NUMERIC(12, 2);
//             END IF;
//         END $$;
//     `);
// };