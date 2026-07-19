const db = require("../db/db");
const asyncHandler = require("../utils/asyncHandler");

const MAX_IMAGE_BYTES = 5 * 1024 * 1024;
// base64 data URLs run ~37% larger than the raw file, so pad the length guard accordingly
const MAX_DATA_URL_LENGTH = MAX_IMAGE_BYTES * 1.4;

exports.getMyProfile = asyncHandler(async (req, res) => {
    const username = req.session.user.username;

    const result = await db.query(
        `SELECT first_name, middle_name, last_name, email, mobile,
                user_name, user_type, bio, photo_url, cover_url, jersey_number, created_at
         FROM "user" WHERE user_name = $1`,
        [username]
    );

    const user = result.rows[0];
    if (!user) return res.status(404).json({ message: "User not found" });

    res.json({ user });
});

exports.getPublicProfile = asyncHandler(async (req, res) => {
    const { username } = req.params;

    const result = await db.query(
        `SELECT first_name, last_name, user_name, user_type, bio, photo_url, cover_url, jersey_number, created_at
         FROM "user" WHERE user_name = $1`,
        [username]
    );

    const user = result.rows[0];
    if (!user) return res.status(404).json({ message: "Player not found" });

    res.json({ user });
});

exports.updateBio = asyncHandler(async (req, res) => {
    const username = req.session.user.username;
    const { bio } = req.body;

    if (typeof bio !== "string" || bio.length > 300) {
        return res.status(400).json({ message: "Bio must be 300 characters or fewer" });
    }

    await db.query(`UPDATE "user" SET bio = $1 WHERE user_name = $2`, [bio, username]);
    res.json({ message: "Bio updated" });
});

exports.updatePhoto = asyncHandler(async (req, res) => {
    const username = req.session.user.username;
    const { photo } = req.body;

    if (typeof photo !== "string" || !photo.startsWith("data:image/")) {
        return res.status(400).json({ message: "Please upload a valid image" });
    }
    if (photo.length > MAX_DATA_URL_LENGTH) {
        return res.status(400).json({ message: "Image is too large — please keep it under 5MB" });
    }

    await db.query(`UPDATE "user" SET photo_url = $1 WHERE user_name = $2`, [photo, username]);
    res.json({ message: "Profile photo updated", photoUrl: photo });
});

exports.updateCover = asyncHandler(async (req, res) => {
    const username = req.session.user.username;
    const { cover } = req.body;

    if (typeof cover !== "string" || !cover.startsWith("data:image/")) {
        return res.status(400).json({ message: "Please upload a valid image" });
    }
    if (cover.length > MAX_DATA_URL_LENGTH) {
        return res.status(400).json({ message: "Image is too large — please keep it under 5MB" });
    }

    await db.query(`UPDATE "user" SET cover_url = $1 WHERE user_name = $2`, [cover, username]);
    res.json({ message: "Cover photo updated", coverUrl: cover });
});

exports.updateJerseyNumber = asyncHandler(async (req, res) => {
    const username = req.session.user.username;
    const { jerseyNumber } = req.body;
    const num = Number(jerseyNumber);

    if (!Number.isInteger(num) || num < 0 || num > 99) {
        return res.status(400).json({ message: "Jersey number must be between 0 and 99" });
    }

    await db.query(`UPDATE "user" SET jersey_number = $1 WHERE user_name = $2`, [num, username]);
    res.json({ message: "Jersey number updated", jerseyNumber: num });
});