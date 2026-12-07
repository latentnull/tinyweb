const test = require("node:test");
const assert = require("node:assert/strict");
const {
    MAX_FILE_BYTES,
    MAX_GUEST_FILE_BYTES,
    MAX_PASTE_CHARACTERS,
    CLIP_CODE_PATTERN,
    createClipboardCode,
    createShareToken,
    getExpiryDays,
    sanitizeFileName
} = require("../src/utils/share");

test("share expiry accepts only the configured durations", () => {
    assert.equal(getExpiryDays(undefined), 7);
    assert.equal(getExpiryDays("1"), 1);
    assert.equal(getExpiryDays(30), 30);
    assert.equal(getExpiryDays(2), null);
});

test("share limits and generated tokens have the expected bounds", () => {
    assert.equal(MAX_FILE_BYTES, 100 * 1024 * 1024);
    assert.equal(MAX_GUEST_FILE_BYTES, 25 * 1024 * 1024);
    assert.equal(MAX_PASTE_CHARACTERS, 100000);
    assert.match(createShareToken(), /^[A-Za-z0-9_-]{43}$/);
    assert.match(createClipboardCode(), CLIP_CODE_PATTERN);
    assert.equal(CLIP_CODE_PATTERN.test("01234567"), false);
});

test("file names drop path components and control characters", () => {
    assert.equal(sanitizeFileName("../folder/report\u0000.pdf"), "report.pdf");
    assert.equal(sanitizeFileName(""), "shared-file");
});
