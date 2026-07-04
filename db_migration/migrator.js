async function runMigrations() {
    try {
        // Order matters! Run tables with no dependencies first.
        await require('./create-table')();  // if you have this

        console.log('All migrations completed successfully.');
        process.exit(0);
    } catch (err) {
        console.error('Migration failed:', err.message);
        process.exit(1);
    }
}

runMigrations();