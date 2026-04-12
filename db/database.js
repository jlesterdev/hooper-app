const sqlite3 = require('sqlite3').verbose();

const db = new sqlite3.Database('./hooper.db', (err) => {
    if (err) {
        console.error(err.message);
    } else {
        console.log('Connected to hooper database.');
    }
});

// Enable foreign keys
db.run("PRAGMA foreign_keys = ON;");

module.exports = db;