module.exports = function requireAuth(req, res, next) {
    if (!req.session || !req.session.user || !req.session.user.id) {
        if (req.originalUrl.startsWith("/api/")) {
            return res.status(401).json({ message: "Session expired. Please log in again." });
        }
        return res.redirect("/login/login.html");
    }
    req.user = { user: req.session.user };
    next();
};