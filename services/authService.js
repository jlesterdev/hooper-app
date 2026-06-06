const bcrypt = require("bcrypt");
const db = require("../db/database");
const userRepo = require("../repositories/userRepository");
const personRepo = require("../repositories/personRepository");
const { calculateAge } = require("../utils/ageUtil");

exports.register = async (data) => {
    const normalized = normalizeData(data);

    const {
        firstName, middleName, lastName, birthdate,
        gender, email, username, password, confirmPassword, userType
    } = normalized;

    if (password !== confirmPassword) {
        throw new Error("Passwords do not match");
    }

    const existing = await userRepo.findByUsername(username);
    if (existing) {
        throw new Error("Username already exists");
    }

    const age = calculateAge(birthdate);
    const hashedPassword = await bcrypt.hash(password, 10);

    return new Promise((resolve, reject) => {
        db.serialize(() => {
            db.run("BEGIN TRANSACTION");

            personRepo.insert(
                { firstName, lastName, birthdate, age, gender, email },
                (err, personId) => {
                    if (err) {
                        db.run("ROLLBACK");
                        return reject(err);
                    }

                    userRepo.insert(
                        { personId, username, hashedPassword, userType },
                        (err, userId) => {
                            if (err) {
                                db.run("ROLLBACK");
                                return reject(err);
                            }

                            db.run("COMMIT");
                            resolve({ personId, userId });
                        }
                    );
                }
            );
        });
    });
};

function normalizeData(data) {
    const result = {};

    Object.keys(data).forEach(key => {
        const value = data[key];

        if (typeof value === "string" && key !== "password" && key !== "confirmPassword" && key !== "username") {
            result[key] = value.toLowerCase().trim();
        } else {
            result[key] = value;
        }
    });

    return result;
}