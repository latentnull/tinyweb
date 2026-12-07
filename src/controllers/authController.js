const prisma = require("../prisma");
const getDatabaseErrorResponse = require("../utils/databaseError");
const { hashPassword, verifyPassword } = require("../utils/password");
const {
    clearSessionCookie,
    createSession,
    deleteSessionFromRequest,
    getUserFromRequest,
    setSessionCookie
} = require("../services/authService");

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const MIN_PASSWORD_LENGTH = 12;
const MAX_PASSWORD_LENGTH = 128;

function normalizeEmail(value) {
    return typeof value === "string" ? value.trim().toLowerCase() : "";
}

function isValidEmail(email) {
    return email.length <= 254 && EMAIL_PATTERN.test(email);
}

async function register(req, res) {
    const email = normalizeEmail(req.body?.email);
    const password = req.body?.password;

    if (!isValidEmail(email)) {
        return res.status(400).json({ message: "Enter a valid email address" });
    }
    if (typeof password !== "string" || password.length < MIN_PASSWORD_LENGTH || password.length > MAX_PASSWORD_LENGTH) {
        return res.status(400).json({
            message: `Password must be ${MIN_PASSWORD_LENGTH}-${MAX_PASSWORD_LENGTH} characters`
        });
    }

    try {
        const user = await prisma.user.create({
            data: {
                email,
                passwordHash: await hashPassword(password)
            }
        });
        const token = await createSession(user.id);
        setSessionCookie(res, token);

        return res.status(201).json({
            user: { id: user.id, email: user.email }
        });
    } catch (err) {
        if (err.code === "P2002") {
            return res.status(409).json({ message: "An account with that email already exists" });
        }
        console.error("Could not register account", err);
        const databaseError = getDatabaseErrorResponse(err);
        if (databaseError) {
            return res.status(databaseError.status).json({ message: databaseError.message });
        }
        return res.status(500).json({ message: "Could not create account" });
    }
}

async function login(req, res) {
    const email = normalizeEmail(req.body?.email);
    const password = req.body?.password;

    if (!isValidEmail(email) || typeof password !== "string" || password.length > MAX_PASSWORD_LENGTH) {
        return res.status(400).json({ message: "Enter a valid email and password" });
    }

    try {
        const user = await prisma.user.findUnique({ where: { email } });
        const passwordMatches = user && await verifyPassword(password, user.passwordHash);
        if (!passwordMatches) {
            return res.status(401).json({ message: "Email or password is incorrect" });
        }

        const token = await createSession(user.id);
        setSessionCookie(res, token);

        return res.json({
            user: { id: user.id, email: user.email }
        });
    } catch (err) {
        console.error("Could not sign in", err);
        const databaseError = getDatabaseErrorResponse(err);
        if (databaseError) {
            return res.status(databaseError.status).json({ message: databaseError.message });
        }
        return res.status(500).json({ message: "Could not sign in" });
    }
}

async function currentUser(req, res) {
    try {
        const user = await getUserFromRequest(req);
        if (!user) {
            return res.status(401).json({ message: "Not signed in" });
        }
        return res.json({ user });
    } catch (err) {
        console.error("Could not load account session", err);
        const databaseError = getDatabaseErrorResponse(err);
        if (databaseError) {
            return res.status(databaseError.status).json({ message: databaseError.message });
        }
        return res.status(500).json({ message: "Could not load account session" });
    }
}

async function logout(req, res) {
    try {
        await deleteSessionFromRequest(req);
        clearSessionCookie(res);
        return res.status(204).end();
    } catch (err) {
        console.error("Could not sign out", err);
        const databaseError = getDatabaseErrorResponse(err);
        if (databaseError) {
            return res.status(databaseError.status).json({ message: databaseError.message });
        }
        return res.status(500).json({ message: "Could not sign out" });
    }
}

module.exports = {
    currentUser,
    login,
    logout,
    register
};
