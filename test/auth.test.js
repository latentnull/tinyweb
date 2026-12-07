const test = require("node:test");
const assert = require("node:assert/strict");
const { hashPassword, verifyPassword } = require("../src/utils/password");

test("password hashes verify without storing the original password", async () => {
    const password = "correct horse battery staple";
    const hash = await hashPassword(password);

    assert.notEqual(hash, password);
    assert.equal(await verifyPassword(password, hash), true);
    assert.equal(await verifyPassword("different password", hash), false);
});

test("malformed password hashes are rejected", async () => {
    assert.equal(await verifyPassword("password", "not-a-scrypt-hash"), false);
});
