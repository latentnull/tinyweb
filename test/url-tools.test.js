const assert = require("node:assert/strict");
const test = require("node:test");
const {
    encodeUrlValue,
    inspectUrlQuery
} = require("../public/urlTools.js");

test("URL encode and decode support component and full-URL modes", () => {
    assert.equal(encodeUrlValue("a b/c", { mode: "component" }), "a%20b%2Fc");
    assert.equal(encodeUrlValue("https://example.test/a b?q=x y", { mode: "url" }), "https://example.test/a%20b?q=x%20y");
    assert.equal(encodeUrlValue("a%20b", { operation: "decode" }), "a b");
    assert.throws(() => encodeUrlValue("%E0%A4%A", { operation: "decode" }), /Could not decode/);
    assert.throws(() => encodeUrlValue("abc", { mode: "unknown" }), /Choose component or full-URL/);
});

test("query inspection accepts HTTP URLs and preserves repeated parameters", () => {
    const result = inspectUrlQuery("https://example.test/path?tag=one&tag=two&empty=");
    assert.equal(result.origin, "https://example.test");
    assert.deepEqual(result.parameters, [
        { name: "tag", value: "one" },
        { name: "tag", value: "two" },
        { name: "empty", value: "" }
    ]);
    assert.throws(() => inspectUrlQuery("/path?x=1"), /absolute URL/);
    assert.throws(() => inspectUrlQuery("javascript:alert(1)"), /HTTP and HTTPS/);
});
