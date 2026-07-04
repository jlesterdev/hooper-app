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

exports.verifyEmail = (req, res) => {
    const { token } = req.query;

    if (!token) {
        return res.status(400).send("Missing verification token");
    }
};