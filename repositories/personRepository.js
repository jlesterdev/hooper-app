const db = require("../db/database");

exports.insert = (data, callback) => {
    const { firstName, middleName, lastName, birthdate, age, gender, email } = data;

    db.run(
        `INSERT INTO person (first_name, middle_name, last_name, birthdate, age, gender, email)
         VALUES (?, ?, ?, ?, ?, ?, ?)`,
        [firstName, middleName, lastName, birthdate, age, gender, email],
        function (err) {
            if (err) return callback(err);
            callback(null, this.lastID);
        }
    );
};