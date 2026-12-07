const { promisify } = require("node:util");
const { randomBytes, scrypt: scryptCallback, timingSafeEqual } = require("node:crypto");

const scrypt = promisify(scryptCallback);
const KEY_LENGTH = 64;
const SCRYPT_OPTIONS = {
    N: 16384,
    r: 8,
    p: 1,
    maxmem: 64 * 1024 * 1024
};

async function hashPassword(password) {
    const salt = randomBytes(16);
    const key = await scrypt(password, salt, KEY_LENGTH, SCRYPT_OPTIONS);

    return `scrypt$${salt.toString("hex")}$${key.toString("hex")}`;
}

async function verifyPassword(password, encodedHash) {
    const [algorithm, saltHex, keyHex] = encodedHash.split("$");
    if (algorithm !== "scrypt" || !/^[a-f0-9]{32}$/i.test(saltHex) || !/^[a-f0-9]{128}$/i.test(keyHex)) {
        return false;
    }

    const expectedKey = Buffer.from(keyHex, "hex");
    const actualKey = await scrypt(password, Buffer.from(saltHex, "hex"), expectedKey.length, SCRYPT_OPTIONS);

    return timingSafeEqual(actualKey, expectedKey);
}

module.exports = {
    hashPassword,
    verifyPassword
};
