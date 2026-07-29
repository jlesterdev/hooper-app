const db = require('../../db/db');

async function ensureMigrationsTable() {
    await db.query(`
        CREATE TABLE IF NOT EXISTS "schema_migration" (
            id            SERIAL PRIMARY KEY,
            path          VARCHAR(255) NOT NULL,
            name          TEXT NOT NULL,
            is_failed     BOOLEAN NOT NULL DEFAULT false,
            error_message TEXT,
            created_at    TIMESTAMPTZ NOT NULL DEFAULT now(),
            deleted_at    TIMESTAMPTZ,
            UNIQUE (path, name)
        )
    `);
}

async function getMigrationStatuses() {
    const { rows } = await db.query('SELECT path, name, is_failed FROM "schema_migration" WHERE deleted_at IS NULL');
    const map = new Map();
    for (const row of rows) {
        map.set(`${row.path}/${row.name}`, row.is_failed); // composite key, path + name
    }
    return map; // "path/name" -> isFailed
}

async function recordSuccess(path, name) {
    await db.query(`
        INSERT INTO "schema_migration" (path, name, is_failed, error_message, created_at)
        VALUES ($1, $2, false, NULL, now())
        ON CONFLICT (path, name) DO UPDATE SET is_failed = false, error_message = NULL, created_at = now()
    `, [path, name]);
}

async function recordFailure(path, name, errorMessage) {
    await db.query(`
        INSERT INTO "schema_migration" (path, name, is_failed, error_message, created_at)
        VALUES ($1, $2, true, $3, now())
        ON CONFLICT (path, name) DO UPDATE SET is_failed = true, error_message = $3, created_at = now()
    `, [path, name, errorMessage]);
}

module.exports = { ensureMigrationsTable, getMigrationStatuses, recordSuccess, recordFailure };