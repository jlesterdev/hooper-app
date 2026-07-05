const bcrypt = require("bcrypt");
const jwt = require("jsonwebtoken");

const db = require("../db/db");
const authService = require("../services/authService");

// ================= LOGIN =================
exports.login = async (req, res) => {
    try {
        let { username, password } = req.body;

        if (!username || !password) {
            return res.status(400).json({ message: "Missing username or password" });
        }

        username = username.trim();

        const result = await db.query(
            `SELECT user_name, password FROM "user" WHERE user_name = $1`,
            [username]
        );

        const user = result.rows[0];
        if (!user) return res.status(400).json({ message: "User not found" });

        const match = await bcrypt.compare(password, user.password);
        if (!match) return res.status(400).json({ message: "Wrong password" });

        req.session.user = { username: user.user_name };

        res.json({ message: "Login successful", username: user.user_name });

    } catch (err) {
        console.log("❌ Login error:", err);
        return res.status(500).json({ message: "Server error" });
    }
};

// ================= LOGOUT =================
exports.logout = (req, res) => {
    req.session.destroy((err) => {
        if (err) return res.status(500).json({ message: "Could not log out" });
        res.clearCookie("connect.sid");
        res.json({ message: "Logged out" });
    });
};

// ================= REGISTER =================
exports.register = async (req, res) => {
    try {
        const result = await authService.register(req.body);
        res.json(result);
    } catch (err) {
        console.log('err', err.message);
        res.status(400).json({ message: err.message });
    }
};

// ================= VERIFY EMAIL =================
exports.verifyEmail = async (req, res) => {
    try {
        const { token } = req.query;
        if (!token) return res.status(400).send("Missing verification token");

        const result = await db.query(
            `SELECT user_name, verify_expires FROM "user" WHERE verify_token = $1`,
            [token]
        );

        const user = result.rows[0];
        if (!user) return res.status(400).send("Invalid or already-used verification link");

        if (new Date(user.verify_expires) < new Date()) {
            return res.status(400).send("Verification link has expired");
        }

        await db.query(
            `UPDATE "user" SET verified = true, verify_token = NULL, verify_expires = NULL WHERE user_name = $1`,
            [user.user_name]
        );

        res.send("Email verified! You can now log in.");
    } catch (err) {
        console.error("Verify error:", err);
        res.status(500).send("Server error");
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