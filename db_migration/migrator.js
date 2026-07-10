const fs = require('fs');
const path = require('path');
const {
    ensureMigrationsTable,
    getMigrationStatuses,
    recordSuccess,
    recordFailure,
} = require('./helper/schema-migration');

const STEPS_DIR = path.join(__dirname, 'step');

function collectMigrationFiles(dir) {
    const entries = fs.readdirSync(dir, { withFileTypes: true })
        .sort((a, b) => a.name.localeCompare(b.name));

    let files = [];
    for (const entry of entries) {
        const fullPath = path.join(dir, entry.name);
        if (entry.isDirectory()) {
            files = files.concat(collectMigrationFiles(fullPath));
        } else if (entry.isFile() && entry.name.endsWith('.js')) {
            files.push(fullPath);
        }
    }
    return files;
}

async function runMigrations() {
    await ensureMigrationsTable();
    const statuses = await getMigrationStatuses(); // "path/name" -> isFailed
    const files = collectMigrationFiles(STEPS_DIR);

    for (const file of files) {
        const relativePath = path.relative(STEPS_DIR, file).split(path.sep).join('/');
        const dirPath = path.dirname(relativePath);   // e.g. "01_create-tables"
        const name = path.basename(file, '.js');      // e.g. "20260710_1_create-address-region"
        const key = `${dirPath}/${name}`;

        const isFailed = statuses.get(key);

        if (isFailed === true) {
            console.log(`Skipped (marked failed, needs manual reset): ${key}`);
            continue;
        }
        if (isFailed === false) {
            continue; // already succeeded, skip silently
        }

        try {
            const migrate = require(file);
            await migrate();
            await recordSuccess(dirPath, name);
            console.log(`Applied: ${key}`);
        } catch (err) {
            await recordFailure(dirPath, name, err.message);
            console.error(`Migration failed: ${key} — ${err.message}`);
            process.exit(1);
        }
    }

    console.log('All migrations completed successfully.');
    process.exit(0);
}

runMigrations();