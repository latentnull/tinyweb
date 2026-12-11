const assert = require("node:assert/strict");
const test = require("node:test");
const {
    convertColor,
    getContrastRatio,
    parseColor
} = require("../public/colorTools.js");

test("color converter accepts short and full HEX, RGB, and HSL values", () => {
    assert.deepEqual(parseColor("#0f8"), { r: 0, g: 255, b: 136 });
    assert.deepEqual(parseColor("#00FF88"), { r: 0, g: 255, b: 136 });
    assert.deepEqual(parseColor("rgb(0, 255, 136)"), { r: 0, g: 255, b: 136 });
    assert.deepEqual(parseColor("hsl(152, 100%, 50%)"), { r: 0, g: 255, b: 136 });
});

test("color conversion returns normalized HEX, RGB, and HSL", () => {
    assert.deepEqual(convertColor("#ff0000"), {
        hex: "#FF0000",
        rgb: "rgb(255, 0, 0)",
        hsl: "hsl(0, 100%, 50%)",
        channels: { r: 255, g: 0, b: 0 },
        hslChannels: { h: 0, s: 100, l: 50 }
    });
    assert.equal(convertColor("hsl(240, 100%, 50%)").hex, "#0000FF");
});

test("color parser rejects invalid formats and out-of-range channels", () => {
    assert.throws(() => parseColor(""), /Enter a color value/);
    assert.throws(() => parseColor("#12"), /3- or 6-digit/);
    assert.throws(() => parseColor("rgb(256, 0, 0)"), /between 0 and 255/);
    assert.throws(() => parseColor("rgb(1.5, 0, 0)"), /whole-number channels/);
    assert.throws(() => parseColor("hsl(0, 110%, 50%)"), /between 0% and 100%/);
    assert.throws(() => parseColor("hsl(0, 50, 50)"), /percentage saturation and lightness/);
});

test("contrast ratio follows WCAG luminance thresholds", () => {
    assert.equal(getContrastRatio("#000", "#fff"), 21);
    assert.equal(getContrastRatio("#777777", "#ffffff"), 4.48);
    assert.equal(getContrastRatio("#ff0000", "#ffffff"), 4);
});
