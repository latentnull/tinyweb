const assert = require("node:assert/strict");
const test = require("node:test");
const { formatJson } = require("../public/jsonFormatter.js");

test("JSON formatter supports pretty, compact, and tab-indented output", () => {
    const input = '{"name":"Tinyweb","active":true}';
    assert.equal(formatJson(input), '{\n  "name": "Tinyweb",\n  "active": true\n}');
    assert.equal(formatJson(input, { compact: true }), '{"name":"Tinyweb","active":true}');
    assert.equal(formatJson(input, { indent: "\t" }), '{\n\t"name": "Tinyweb",\n\t"active": true\n}');
});

test("JSON formatter reports empty input and syntax errors", () => {
    assert.throws(() => formatJson("  "), /Enter JSON to format/);
    assert.throws(() => formatJson('{\n  "name":,\n}'), /Invalid JSON(?: at line \d+, column \d+)?:/);
});
