const { createHash, randomBytes } = require("node:crypto");
const prisma = require("../prisma");

const COOKIE_NAME = "tinyweb_session";
const SESSION_DURATION_SECONDS = 7 * 24 * 60 * 60;

function getSessionToken(req) {
    const cookieHeader = req.headers.cookie || "";
    const sessionCookie = cookieHeader.split(";")
        .map(cookie => cookie.trim())
        .find(cookie => cookie.startsWith(`${COOKIE_NAME}=`));

    return sessionCookie ? sessionCookie.slice(COOKIE_NAME.length + 1) : null;
}

function getTokenHash(token) {
    return createHash("sha256").update(token).digest("hex");
}

function setSessionCookie(res, token) {
    const secure = process.env.NODE_ENV === "production" || process.env.VERCEL === "1" ? "; Secure" : "";
    res.setHeader(
        "Set-Cookie",
        `${COOKIE_NAME}=${token}; HttpOnly; Path=/; SameSite=Lax; Max-Age=${SESSION_DURATION_SECONDS}${secure}`
    );
}

function clearSessionCookie(res) {
    const secure = process.env.NODE_ENV === "production" || process.env.VERCEL === "1" ? "; Secure" : "";
    res.setHeader(
        "Set-Cookie",
        `${COOKIE_NAME}=; HttpOnly; Path=/; SameSite=Lax; Max-Age=0${secure}`
    );
}

async function createSession(userId) {
    const token = randomBytes(32).toString("base64url");
    const expiresAt = new Date(Date.now() + SESSION_DURATION_SECONDS * 1000);

    await prisma.session.create({
        data: {
            tokenHash: getTokenHash(token),
            userId,
            expiresAt
        }
    });

    return token;
}

async function getUserFromRequest(req) {
    const token = getSessionToken(req);
    if (!token) {
        return null;
    }

    const tokenHash = getTokenHash(token);
    const session = await prisma.session.findUnique({
        where: { tokenHash },
        include: { user: true }
    });

    if (!session) {
        return null;
    }

    if (session.expiresAt <= new Date()) {
        await prisma.session.delete({ where: { tokenHash } });
        return null;
    }

    return {
        id: session.user.id,
        email: session.user.email
    };
}

async function deleteSessionFromRequest(req) {
    const token = getSessionToken(req);
    if (token) {
        await prisma.session.deleteMany({
            where: { tokenHash: getTokenHash(token) }
        });
    }
}

module.exports = {
    clearSessionCookie,
    createSession,
    deleteSessionFromRequest,
    getUserFromRequest,
    setSessionCookie
};
