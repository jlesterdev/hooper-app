const express = require("express");
const router = express.Router();

const { register, login, dashboard } = require("../controllers/authController");
const auth = require("../middleware/authMiddleware");
const limiter = require("../middleware/rateLimiter");

// routes
router.post("/register", register);
router.post("/login", limiter, login);
router.get("/dashboard", auth, dashboard);

module.exports = router;
