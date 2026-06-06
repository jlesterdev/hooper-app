const bcrypt = require("bcrypt");
const jwt = require("jsonwebtoken");

const db = require("../db/database");

const authService = require("../services/authService");

// ================= LOGIN =================
exports.login = async (req, res) => {
    try {
        let { username, password } = req.body;

        // 🛑 INPUT VALIDATION
        if (!username || !password) {
            return res.status(400).json({ message: "Missing username or password" });
        }

        username = username.trim();

        // 🔍 GET USER FROM DATABASE
        db.get(
            "SELECT user_name, password FROM user WHERE user_name = ?",
            [username],
            async (err, user) => {
                if (err) {
                    return res.status(500).json({ message: err.message });
                }

                if (!user) {
                    return res.status(400).json({ message: "User not found" });
                }
                
                // 🔐 Compare password
                const match = await bcrypt.compare(password, user.password);
                
                if (!match) {
                    return res.status(400).json({ message: "Wrong password" });
                }

                // 🎟️ Generate token
                const token = jwt.sign(
                    { username: user.user_name },
                    process.env.JWT_SECRET,
                    { expiresIn: "1h" }
                );

                res.json({
                    message: "Login successful",
                    token
                });
            }
        );

    } catch (err) {
        console.log("❌ Login error:", err);
        return res.status(500).json({ message: "Server error" });
    }
};

// ================= REGISTER =================
// exports.register = async (req, res) => {
//     try {
//         let {
//             firstName,
//             middleName,
//             lastName,
//             birthdate,
//             age,
//             gender,
//             email,
//             mobile,
//             username,
//             password,
//             confirmPassword,
//             userType
//         } = req.body;

//         // 🛑 VALIDATION
//         if (!firstName || !lastName || !birthdate || !gender || !email || !username || !password || !confirmPassword) {
//             return res.status(400).json({ message: "Missing required fields" });
//         }

//         if (password !== confirmPassword) {
//             return res.status(400).json({ message: "Passwords do not match" });
//         }

//         username = username.trim();

//         // 🔍 CHECK IF USER EXISTS
//         db.get(
//             "SELECT user_name FROM user WHERE user_name = ?",
//             [username],
//             async (err, existingUser) => {
//                 if (err) {
//                     return res.status(500).json({ message: err.message });
//                 }

//                 if (existingUser) {
//                     return res.status(400).json({ message: "Username already exists" });
//                 }

//                 db.serialize(() => {
//                     db.run("BEGIN TRANSACTION");
//                     db.run(
//                         `INSERT INTO person 
//                         (first_name, middle_name, last_name, birthdate, age, gender, email, mobile_no)
//                         VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
//                         [firstName, middleName, lastName, birthdate, age, gender, email, mobile],
//                         async function (err) {
//                             if (err) {
//                                 db.run("ROLLBACK");
//                                 return res.status(500).json({ message: err.message });
//                             }

//                             const personId = this.lastID;

//                             try {
//                                 const hashedPassword = await bcrypt.hash(password, 10);

//                                 db.run(
//                                     `INSERT INTO user 
//                                     (person_id, user_name, password, user_type)
//                                     VALUES (?, ?, ?, ?)`,
//                                     [personId, username, hashedPassword, userType],
//                                     function (err) {
//                                         if (err) {
//                                             db.run("ROLLBACK");
//                                             return res.status(500).json({ message: err.message });
//                                         }

//                                         db.run("COMMIT");

//                                         res.json({
//                                             message: "Registration successful",
//                                             personId,
//                                             userId: this.lastID
//                                         });
//                                     }
//                                 );

//                             } catch (err) {
//                                 db.run("ROLLBACK");
//                                 return res.status(500).json({ message: "Hash error" });
//                             }
//                         }
//                     );
//                 });
//             }
//         );
//     } catch (err) {
//         console.log("❌ Register error:", err);
//         res.status(500).json({ message: "Server error" });
//     }
// };


exports.register = async (req, res) => {
    try {
        const result = await authService.register(req.body);
        res.json(result);
    } catch (err) {
        console.log('err', err);
        res.status(400).json({ message: err.message });
    }
};

// ================= PROTECTED =================
exports.dashboard = (req, res) => {
    try {
        res.json({ message: "Welcome " + req.user.username });
    } catch (err) {
        res.status(500).json({ message: "Server error" });
    }
};