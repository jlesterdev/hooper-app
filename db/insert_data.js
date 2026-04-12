const sqlite3 = require('sqlite3').verbose();

// Open database
const db = new sqlite3.Database('../hooper.db', (err) => {
    if (err) {
        console.error(err.message);
    } else {
        console.log('Connected to hooper database.');
    }
});

// INSERT DATA
db.run(`
    INSERT INTO user (
        person_id,
        user_name,
        password,
        user_type,
        is_active
    )
    VALUES (?, ?, ?, ?, ?)
`, [
    1,
    'admin',
    '$2b$10$5xWSBhD9M.hNT/JTWsQCa.KaOET.DKaidMpbHv2lZWjelNYW7BQ3O',
    1,
    1
], function (err) {
    if (err) {
        console.error(err.message);
    } else {
        console.log(`Row inserted successfully. ID: ${this.lastID}`);
    }
});

// Close connection (optional delay for safety)
db.close((err) => {
    if (err) {
        console.error(err.message);
    } else {
        console.log('Database closed.');
    }
});