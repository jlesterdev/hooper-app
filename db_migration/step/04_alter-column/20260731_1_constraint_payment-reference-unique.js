const db = require('../../../db/db');

module.exports = async function addPaymentReferenceUniqueConstraint() {
    await db.query(`
        DO $$
        BEGIN
            IF NOT EXISTS (
                SELECT 1
                FROM pg_constraint
                WHERE conname = 'uq_payment_reference_number'
            ) THEN
                ALTER TABLE "payment"
                ADD CONSTRAINT uq_payment_reference_number
                UNIQUE (reference_number);
            END IF;
        END $$;
    `);
};
