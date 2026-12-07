const { randomBytes, randomInt } = require("node:crypto");

const MAX_FILE_BYTES = 100 * 1024 * 1024;
const MAX_GUEST_FILE_BYTES = 25 * 1024 * 1024;
const MAX_PASTE_CHARACTERS = 100000;
const EXPIRY_OPTIONS = [1, 7, 30];
const TOKEN_PATTERN = /^[A-Za-z0-9_-]{43}$/;
const CLIP_CODE_PATTERN = /^[2-9A-HJ-NP-Z]{8}$/;
const UPLOAD_PATH_PATTERN = /^uploads\/[a-f0-9-]{36}$/i;
const CLIP_CODE_CHARACTERS = "23456789ABCDEFGHJKLMNPQRSTUVWXYZ";

function createShareToken() {
    return randomBytes(32).toString("base64url");
}

function createClipboardCode() {
    return Array.from({ length: 8 }, () =>
        CLIP_CODE_CHARACTERS[randomInt(CLIP_CODE_CHARACTERS.length)]
    ).join("");
}

function getExpiryDays(value) {
    const days = value === undefined || value === null || value === "" ? 7 : Number(value);
    return EXPIRY_OPTIONS.includes(days) ? days : null;
}

function sanitizeFileName(value) {
    if (typeof value !== "string") {
        return "shared-file";
    }

    const fileName = value.replace(/\\/g, "/").split("/").pop()
        .replace(/[\u0000-\u001f\u007f]/g, "")
        .trim()
        .slice(0, 180);

    return fileName || "shared-file";
}

module.exports = {
    EXPIRY_OPTIONS,
    CLIP_CODE_PATTERN,
    MAX_GUEST_FILE_BYTES,
    MAX_FILE_BYTES,
    MAX_PASTE_CHARACTERS,
    TOKEN_PATTERN,
    UPLOAD_PATH_PATTERN,
    createClipboardCode,
    createShareToken,
    getExpiryDays,
    sanitizeFileName
};
