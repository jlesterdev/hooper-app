const bcrypt = require("bcrypt");
const crypto = require("crypto");
const db = require("../db/db");
const { sendMail } = require("../config/mailer");
const { verificationEmailTemplate } = require("../utils/emailTemplates");

exports.register = async function register(body) {
    const {
        firstName, middleName, lastName, birthdate, gender,
        email, mobile, username, password, confirmPassword, userType, terms
    } = body;

    // ── Validation ──
    if (!firstName || !lastName || !birthdate || !gender || !email ||
        !mobile || !username || !password || !confirmPassword || !userType) {
        throw new Error("All required fields must be filled out");
    }

    if (!terms) {
        throw new Error("You must agree to the Terms of Service and Privacy Policy");
    }

    if (password !== confirmPassword) {
        throw new Error("Passwords do not match");
    }

    if (password.length < 8) {
        throw new Error("Password must be at least 8 characters");
    }

    // Normalize so "Name@Gmail.com" and "name@gmail.com" are treated as the same account
    const normalizedEmail = email.trim().toLowerCase();

    // ── Check for existing username or email ──
    const existing = await db.query(
        `SELECT id, user_name, email FROM "user" WHERE user_name = $1 OR lower(email) = $2`,
        [username, normalizedEmail]
    );

    if (existing.rows.some(row => row.user_name === username)) {
        throw new Error("Username is already taken");
    }
    if (existing.rows.some(row => row.email.toLowerCase() === normalizedEmail)) {
        throw new Error("An account with this email already exists");
    }

    // ── Hash password ──
    const hashedPassword = await bcrypt.hash(password, 10);

    // ── Generate verification token (expires in 24h) ──
    const verifyToken = crypto.randomBytes(32).toString("hex");
    const verifyExpires = new Date(Date.now() + 24 * 60 * 60 * 1000);

    const mobileWithPrefix = '+63' + mobile;
    
    // ── Insert user ──
    const result = await db.query(
        `INSERT INTO "user"
            (first_name, middle_name, last_name, birthdate, gender,
             email, mobile, user_name, password, user_type,
             verified, verify_token, verify_expires, terms_accepted_at)
         VALUES
            ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, false, $11, $12, now())
         RETURNING id, user_name, email`,
        [
            firstName, middleName || null, lastName, birthdate, gender,
            normalizedEmail, mobileWithPrefix, username, hashedPassword, userType,
            verifyToken, verifyExpires
        ]
    );

    const newUser = result.rows[0];

    // ── Send verification email (non-blocking — don't fail registration if email fails) ──
    try {
        const verifyLink = `${process.env.APP_URL}/api/auth/verify?token=${verifyToken}`;
        await sendMail({
            to: newUser.email,
            subject: "Verify your Courza account",
            html: verificationEmailTemplate(firstName, verifyLink),
        });
    } catch (mailErr) {
        console.error("Failed to send verification email:", mailErr.message);
    }

    return { message: "Registration successful! Please check your email to verify your account." };
};