const test = require("node:test");
const assert = require("node:assert/strict");
const { job } = require("../public/toolJobs");
const { organizeTags, checkPost, generateIds, decodeToken } = require("../public/textExtras");

test("literal replace preserves replacement tokens and handles metacharacters", async () => {
    assert.deepEqual(await job({ text: "a.b.c", pattern: ".", literal: true, replacement: "$&" }),
        { text: "a$&b$&c", count: 2 });
    await assert.rejects(job({ text: "a", pattern: "", literal: true }), /pattern/);
});

test("regex replace expands groups and bounds output", async () => {
    assert.deepEqual(await job({ text: "cat cat", pattern: "(ca)t", replacement: "$1r", flags: "g" }),
        { text: "car car", count: 2 });
    await assert.rejects(job({ text: "a".repeat(5000), pattern: "a", replacement: "b".repeat(500), flags: "g" }), /large/);
});

test("line diff preserves unchanged lines and marks edits", async () => {
    const parts = await job({ kind: "diff", before: "a\nb\n", after: "a\nc\n" });
    assert.deepEqual(parts.map(p => p.type), ["same", "removed", "added"]);
    assert.equal(parts[1].text, "b\n");
    assert.deepEqual(await job({ kind: "diff", before: "", after: "" }), []);
});

test("hashtags normalize punctuation, case and Unicode before sorting", () => {
    assert.deepEqual(organizeTags(" #z #Hello, hello #z! #hello"), ["#hello", "#z"]);
    assert.deepEqual(organizeTags("café #cafe\u0301"), ["#café"]);
    assert.deepEqual(organizeTags(" # "), []);
});

test("post preview respects grapheme boundaries and skips email mentions", () => {
    const post = checkPost("👍🏾! #test @name a@b.com", 1);
    assert.equal(post.preview, "👍🏾");
    assert.equal(post.hashtags, 1);
    assert.equal(post.mentions, 1);
    assert.equal(checkPost("👍🏾!", 2).length, 2);
    assert.throws(() => checkPost("test", 0));
});

test("markup formatters indent nested input and reject unfinished elements", async () => {
    const format = (language, text) => job({ kind: "format", language, text });
    assert.match(await format("HTML", "<div><br><p>Hi</p></div>"), /<p>Hi<\/p>/);
    assert.match(await format("XML", "<items><item/></items>"), /\n  <item/);
    await assert.rejects(format("HTML", "<section>"), /closing tag/);
    await assert.rejects(format("XML", "<items>"));
    await assert.rejects(format("XML", "<items><one></two></items>"), /Expected/);
    await assert.rejects(format("HTML", "  "), /snippet/);
});

test("SQL and CSS formatting report syntax errors", async () => {
    const format = (language, text) => job({ kind: "format", language, text });
    assert.match(await format("SQL", "select id from orders"), /SELECT\s+id\s+FROM/);
    assert.match(await format("CSS", "p{color:red}"), /color: red;/);
    await assert.rejects(format("CSS", "p {"));
    await assert.rejects(format("SQL", "SELECT ("));
});

test("regex tests show named groups, respect flags and cap matches", async () => {
    const input = { test: true, pattern: "(?<letter>a)", text: "Aa", flags: "gi" };
    const matches = await job(input);
    assert.equal(matches.length, 2);
    assert.equal(JSON.parse(matches[0]).named.letter, "A");
    assert.equal((await job({ ...input, flags: "" })).length, 1);
    await assert.rejects(job({ ...input, pattern: "[" }), /Invalid pattern/);
    await assert.rejects(job({ ...input, flags: "gg" }), /Invalid pattern/);
    await assert.rejects(job({ ...input, text: "a".repeat(501) }), /Too many/);
    await assert.rejects(job({ ...input, text: "a".repeat(100001) }), /100,000/);
});

test("UUID batches use v4 and enforce count bounds", () => {
    const ids = generateIds(5).split("\n");
    assert.equal(new Set(ids).size, 5);
    ids.forEach(id => assert.match(id, /^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/));
    assert.throws(() => generateIds(0));
    assert.throws(() => generateIds(101));
});

test("JWT inspection decodes UTF-8 JSON without asserting validity", () => {
    const payload = { name: "你好" };
    const encoded = Buffer.from(JSON.stringify(payload)).toString("base64url");
    assert.deepEqual(decodeToken("e30." + encoded + ".example"), { header: {}, payload });
    assert.throws(() => decodeToken("not.a.token"), /JSON/);
    assert.throws(() => decodeToken("e30.e30"), /three-part/);
    assert.throws(() => decodeToken("e30.W10."), /JSON/);
});
