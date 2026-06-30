const bcrypt = require("bcrypt");
const db = require("../db/database");
const personRepo = require("../repositories/registration/registrationRepository");
const { calculateAge } = require("../utils/ageUtil");

// ✅ define normalizeData
const normalizeData = (data) => ({
    firstName: data.firstName?.trim(),
    middleName: data.middleName?.trim() || null,
    lastName: data.lastName?.trim(),
    birthdate: data.birthdate,
    gender: data.gender,
    email: data.email?.toLowerCase().trim(),
    mobile: data.mobile?.trim(),
    username: data.username?.toLowerCase().trim(),
    password: data.password,
    confirmPassword: data.confirmPassword,
    userType: parseInt(data.userType)
});

exports.register = async (data) => {
    const normalized = normalizeData(data);

    const {
        firstName, middleName, lastName, birthdate,
        gender, email, mobile, username, password, confirmPassword, userType
    } = normalized;

    if (password !== confirmPassword) {
        throw new Error("Passwords do not match");
    }

    const existing = await personRepo.findByUsername(username);
    
    if (existing) {
        throw new Error("Username already exists");
    }

    const hashedPassword = await bcrypt.hash(password, 10);

    return new Promise((resolve, reject) => {
        db.serialize(() => {
            db.run("BEGIN TRANSACTION");

            // ✅ now passes middleName and mobile
            personRepo.insertPerson(
                { firstName, middleName, lastName, birthdate, gender, email, mobile },
                (err, personId) => {
                    if (err) {
                        db.run("ROLLBACK");
                        return reject(err);
                    }

                    personRepo.insertUser(
                        { personId, username, hashedPassword, userType },
                        (err, userId) => {
                            if (err) {
                                db.run("ROLLBACK");
                                return reject(err);
                            }

                            db.run("COMMIT");
                            resolve({ message: "Registration successful", personId, userId });
                        }
                    );
                }
            );
        });
    });
};