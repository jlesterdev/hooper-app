const db = require("../../db/database");

exports.insertPerson = (data, callback) => {
    const { firstName, middleName, lastName, birthdate, gender, email, mobile } = data;

    db.run(
        `INSERT INTO person (first_name, middle_name, last_name, birthdate, gender, email, mobile_no)
         VALUES (?, ?, ?, ?, ?, ?, ?)`,
        [firstName, middleName, lastName, birthdate, gender, email, mobile],
        function (err) {
            if (err) return callback(err);
            callback(null, this.lastID);
        }
    );
};

exports.findByUsername = (username) => {
    return new Promise((resolve, reject) => {
        db.get(
            "SELECT * FROM user WHERE is_active <> 0 AND user_name = ?",
            [username],
            (err, row) => {
                if (err) return reject(err);
                resolve(row);
            }
        );
    });
};

exports.insertUser = (data, callback) => {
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