const db = require("../db/database");

exports.findByUsername = (username) => {
    return new Promise((resolve, reject) => {
        db.get(
            "SELECT * FROM user WHERE user_name = ?",
            [username],
            (err, row) => {
                if (err) return reject(err);
                resolve(row);
            }
        );
    });
};

exports.insert = (data, callback) => {
    const { personId, username, hashedPassword, userType } = data;

    db.run(
        `INSERT INTO user (person_id, user_name, password, user_type)
         VALUES (?, ?, ?, ?)`,
        [personId, username, hashedPassword, userType],
        function (err) {
            if (err) return callback(err);
            callback(null, this.lastID);
        }
    );
};