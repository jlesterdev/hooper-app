const express = require("express");
const router = express.Router();

const { login, register, dashboard } = require("../controllers/authController");

const auth = require("../middleware/authMiddleware");
const limiter = require("../middleware/rateLimiter");

// routes
router.post("/login", limiter, login);
router.post("/register", register);
router.get("/dashboard", auth, dashboard);

module.exports = router;