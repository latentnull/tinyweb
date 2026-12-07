const { getUserFromRequest } = require("../services/authService");

async function requireAuth(req, res, next) {
    const user = await getUserFromRequest(req);
    if (!user) {
        return res.status(401).json({ message: "Sign in to continue" });
    }

    req.user = user;
    return next();
}

module.exports = requireAuth;
