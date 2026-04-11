const rateLimit = require("express-rate-limit");

const limiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 mins
  max: 5, // limit each IP
  message: "Too many login attempts. Try again later."
});

module.exports = limiter;
