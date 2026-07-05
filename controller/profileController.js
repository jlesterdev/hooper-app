const db = require("../db/db");

exports.getMyProfile = async (req, res) => {
    try {
        const username = req.session.user.username;

        const result = await db.query(
            `SELECT first_name, middle_name, last_name, email, mobile,
                    user_name, user_type, bio, created_at
             FROM "user" WHERE user_name = $1`,
            [username]
        );

        const user = result.rows[0];
        if (!user) return res.status(404).json({ message: "User not found" });

        res.json({ user });
    } catch (err) {
        console.error("Get profile error:", err);
        res.status(500).json({ message: "Server error" });
    }
};

exports.getPublicProfile = async (req, res) => {
    try {
        const { username } = req.params;

        const result = await db.query(
            `SELECT first_name, last_name, user_name, user_type, bio, created_at
             FROM "user" WHERE user_name = $1`,
            [username]
        );

        const user = result.rows[0];
        if (!user) return res.status(404).json({ message: "Player not found" });

        res.json({ user });
    } catch (err) {
        console.error("Get public profile error:", err);
        res.status(500).json({ message: "Server error" });
    }
};

exports.updateBio = async (req, res) => {
    try {
        const username = req.session.user.username;
        const { bio } = req.body;

        if (typeof bio !== "string" || bio.length > 300) {
            return res.status(400).json({ message: "Bio must be 300 characters or fewer" });
        }

        await db.query(`UPDATE "user" SET bio = $1 WHERE user_name = $2`, [bio, username]);
        res.json({ message: "Bio updated" });
    } catch (err) {
        console.error("Update bio error:", err);
        res.status(500).json({ message: "Server error" });
    }
};