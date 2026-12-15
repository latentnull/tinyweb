const assert = require("node:assert/strict");
const test = require("node:test");
const {
    UNIT_DEFINITIONS,
    convertUnit
} = require("../public/unitConverter.js");

test("unit conversions cover all categories, temperature offsets, and invalid input", () => {
    for (const [category, units] of Object.entries(UNIT_DEFINITIONS)) {
        const [from, to] = Object.keys(units);
        const original = 7.25;
        const converted = convertUnit(original, category, from, to);
        const roundTrip = convertUnit(converted, category, to, from);
        assert.ok(Math.abs(roundTrip - original) < 1e-8, `${category} round trip`);
    }
    assert.equal(convertUnit(32, "temperature", "f", "c"), 0);
    assert.equal(convertUnit(1, "length", "km", "m"), 1000);
    assert.equal(convertUnit(1, "data", "mib", "kib"), 1024);
    assert.throws(() => convertUnit("abc", "length", "m", "km"), /valid number/);
    assert.throws(() => convertUnit(1, "length", "m", "kg"), /valid units/);
});
