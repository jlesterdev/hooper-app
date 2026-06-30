const sqlite3 = require('sqlite3').verbose();

// Open database
const db = new sqlite3.Database('../hooper.db', (err) => {
    if (err) {
        console.error(err.message);
        return;
    }

    console.log('Connected to hooper database.');

    migrate();
});

function migrate() {
    // Check if mobile_no column already exists
    db.all(`PRAGMA table_info(person)`, (err, columns) => {
        if (err) {
            console.error(err.message);
            closeDatabase();
            return;
        }

        const columnExists = columns.some(column => column.name === 'mobile_no');

        if (columnExists) {
            console.log('Column "mobile_no" already exists. Skipping migration.');
            insertData();
            return;
        }

        console.log('Adding "mobile_no" column...');

        db.run(
            `ALTER TABLE person ADD COLUMN mobile_no TEXT`,
            (err) => {
                if (err) {
                    console.error(err.message);
                    closeDatabase();
                    return;
                }

                console.log('Column "mobile_no" added successfully.');
                insertData();
            }
        );
    });
}