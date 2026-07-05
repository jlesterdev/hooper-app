const jwt = require("jsonwebtoken");

module.exports = (req, res, next) => {
  const header = req.headers.authorization;

  if (!header) return res.status(401).json({ message: "No token" });

  const token = header.split(" ")[1];

  try {
    const verified = jwt.verify(token, process.env.JWT_SECRET);
    req.user = verified;
    next();
  } catch {
    res.status(403).json({ message: "Invalid token" });
  }
};

module.exports = function requireAuth(req, res, next) {
    if (!req.session || !req.session.user) {
        if (req.originalUrl.startsWith("/api/")) {
            return res.status(401).json({ message: "Session expired. Please log in again." });
        }
        return res.redirect("/login/login.html");
    }
    next();
};
