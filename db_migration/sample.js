const sqlite3 = require('sqlite3').verbose();

const db = new sqlite3.Database('../hooper.db', (err) => {
    if (err) return console.error(err.message);
    console.log('Connected to hooper database.');
});

// Prevent lock errors
db.configure('busyTimeout', 5000);
db.run('PRAGMA journal_mode = WAL;');

db.serialize(() => {
    db.run(`
        UPDATE user
        SET
            is_active = ?
        WHERE person_id = ?
    `, [
        0,
        3
    ], function (err) {
        if (err) return console.error(err.message);
        console.log(`Rows updated: ${this.changes}`);

        db.close((err) => {
            if (err) return console.error(err.message);
            console.log('Database closed.');
        });
    });
});