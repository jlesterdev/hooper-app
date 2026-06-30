const sqlite3 = require('sqlite3').verbose();

// Create or open database
const db = new sqlite3.Database('../hooper.db', (err) => {
    if (err) {
        console.error(err.message);
    }
    console.log('Connected to hooper database.');
});

// Create table
db.run(`
    CREATE TABLE IF NOT EXISTS user (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        person_id INTEGER NOT NULL,
        user_name TEXT NOT NULL,
        password TEXT NOT NULL,
        user_type INTEGER NOT NULL,
        is_active INTEGER DEFAULT 1,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        deleted_at DATETIME,

        FOREIGN KEY (person_id) REFERENCES person(id)
    )
`, (err) => {
    if (err) {
        console.error(err.message);
    }
    console.log('Table person created or already exists.');
});

// Close connection
db.close();