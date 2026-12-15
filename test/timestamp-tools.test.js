const assert = require("node:assert/strict");
const test = require("node:test");
const {
    formatRelativeTime,
    getTimestampFormats,
    parseTimestampInput
} = require("../public/timestampTools.js");

test("timestamp parsing handles seconds, milliseconds, ISO, and invalid inputs", () => {
    assert.equal(parseTimestampInput("1700000000", "seconds"), 1700000000000);
    assert.equal(parseTimestampInput("1700000000000", "milliseconds"), 1700000000000);
    assert.equal(parseTimestampInput("2023-11-14T22:13:20.000Z", "iso"), 1700000000000);
    assert.throws(() => parseTimestampInput("12abc", "seconds"), /numeric epoch/);
    assert.throws(() => parseTimestampInput("not a date", "iso"), /valid ISO/);
    assert.throws(() => parseTimestampInput("", "seconds"), /Enter a timestamp/);
});

test("timestamp formats include stable UTC/ISO output and relative time", () => {
    const now = 1700000000000;
    const formats = getTimestampFormats(now + 120000, now);
    assert.equal(formats.milliseconds, "1700000120000");
    assert.equal(formats.seconds, "1700000120");
    assert.equal(formats.iso, "2023-11-14T22:15:20.000Z");
    assert.equal(formats.utc, "Tue, 14 Nov 2023 22:15:20 GMT");
    assert.match(formats.relative, /2 minutes/);
    assert.equal(formatRelativeTime(now - 86400000, now), "yesterday");
    assert.throws(() => getTimestampFormats(Number.NaN), /supported date range/);
});
