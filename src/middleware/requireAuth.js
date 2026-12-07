const { getUserFromRequest } = require("../services/authService");
const getDatabaseErrorResponse = require("../utils/databaseError");

async function requireAuth(req, res, next) {
    try {
        const user = await getUserFromRequest(req);
        if (!user) {
            return res.status(401).json({ message: "Sign in to continue" });
        }

        req.user = user;
        return next();
    } catch (err) {
        console.error("Could not verify account session", err);
        const databaseError = getDatabaseErrorResponse(err);
        if (databaseError) {
            return res.status(databaseError.status).json({ message: databaseError.message });
        }
        return next(err);
    }
}

module.exports = requireAuth;
