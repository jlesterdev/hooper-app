module.exports = function requireOrganizer(req, res, next) {
    if (!req.session.user || req.session.user.userType !== 1) {
        return res.status(403).json({ message: "Organizer access required" });
    }
    next();
};
