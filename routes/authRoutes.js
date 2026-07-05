const express = require("express");
const router = express.Router();

const { login, register, dashboard } = require("../controller/authController");

const auth = require("../middleware/authMiddleware");
const limiter = require("../middleware/rateLimiter");
const authController = require("../controller/authController");

// routes
router.post("/login", limiter, login);
router.post("/register", register);
router.get("/dashboard", auth, dashboard);
router.get("/verify", authController.verifyEmail);
router.post("/logout", authController.logout);

module.exports = router;