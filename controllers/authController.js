const bcrypt = require("bcrypt");
const jwt = require("jsonwebtoken");
const fs = require("fs");
const path = require("path");

// ✅ FIX 1: safe absolute path (VERY IMPORTANT)
const USERS_FILE = path.join(__dirname, "../data/users.json");


// ================= SAFE READ USERS =================
const getUsers = () => {
    try {
        if (!fs.existsSync(USERS_FILE)) {
            fs.writeFileSync(USERS_FILE, "[]");
        }

        const data = fs.readFileSync(USERS_FILE, "utf8");

        // prevent crash if file is empty
        return data ? JSON.parse(data) : [];
    } catch (err) {
        console.log("❌ Error reading users file:", err);
        return [];
    }
};


// ================= SAVE USERS =================
const saveUsers = (data) => {
    try {
        fs.writeFileSync(USERS_FILE, JSON.stringify(data, null, 2));
    } catch (err) {
        console.log("❌ Error saving users file:", err);
    }
};


// ================= REGISTER =================
exports.register = async (req, res) => {
    try {
        let { username, password } = req.body;

        if (!username || !password) {
            return res.status(400).json({ message: "All fields required" });
        }

        username = username.trim();

        const users = getUsers();

        const existingUser = users.find(u => u.username === username);

        if (existingUser) {
            return res.status(400).json({ message: "User already exists" });
        }

        const hash = await bcrypt.hash(password, 12);

        users.push({ username, password: hash });
        saveUsers(users);

        res.json({ message: "Registered successfully" });

    } catch (err) {
        console.log("❌ Register error:", err);
        res.status(500).json({ message: "Server error" });
    }
};


// ================= LOGIN =================
exports.login = async (req, res) => {
    try {
        console.log("📥 BODY:", req.body);

        let { username, password } = req.body;

        // 🛑 INPUT VALIDATION
        if (!username || !password) {
            return res.status(400).json({ message: "Missing username or password" });
        }

        username = username.trim();

        // 🧠 LOAD USERS
        const users = getUsers();
        console.log("📦 USERS:", users);

        // 🔍 FIND USER
        const user = users.find(u => u.username === username);

        if (!user) {
            console.log("❌ User not found");
            return res.status(400).json({ message: "User not found" });
        }

        console.log("👤 FOUND USER:", user.username);

        // 🚨 SECURITY CHECK (IMPORTANT FIX)
        // prevents accidentally passing hashed password from frontend
        if (password.startsWith("$2b$")) {
            console.log("🚨 HASH DETECTED IN LOGIN INPUT - INVALID");
            return res.status(400).json({
                message: "Invalid login input"
            });
        }

        // 🔐 COMPARE PASSWORD
        const match = await bcrypt.compare(password, user.password);

        console.log("🔐 PASSWORD MATCH:", match);

        if (!match) {
            return res.status(400).json({ message: "Wrong password" });
        }

        // 🎟️ CREATE TOKEN
        const token = jwt.sign(
            { username: user.username },
            process.env.JWT_SECRET,
            { expiresIn: "1h" }
        );

        console.log("✅ LOGIN SUCCESS");

        return res.json({
            message: "Login successful",
            token
        });

    } catch (err) {
        console.log("❌ Login error:", err);
        return res.status(500).json({ message: "Server error" });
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
