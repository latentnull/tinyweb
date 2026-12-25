const test = require("node:test");
const assert = require("node:assert/strict");
const { cleanText, countText } = require("../public/textTools");

test("counter includes whitespace but ignores punctuation-only sentences", () => {
    assert.deepEqual(countText(""), { words: 0, characters: 0, sentences: 0, readingTime: "0 sec" });
    assert.deepEqual(countText(" \t\n..."), { words: 0, characters: 6, sentences: 0, readingTime: "0 sec" });
    assert.deepEqual(countText("One two. Three!"), { words: 3, characters: 15, sentences: 2, readingTime: "1 sec" });
});

test("counter recognizes graphemes, contractions and multilingual sentences", () => {
    assert.equal(countText("👩🏾‍💻e\u0301").characters, 2);
    assert.equal(countText("It's 3.14").words, 2);
    assert.equal(countText("Hello! नमस्ते। 你好。").sentences, 3);
});

test("reading time rounds up to seconds at 200 words per minute", () => {
    assert.equal(countText("word ".repeat(200)).readingTime, "1 min");
    assert.equal(countText("word ".repeat(201)).readingTime, "1 min 1 sec");
});

test("cleaner preserves line boundaries and applies only selected cleanup", () => {
    const input = "  One\t  two  \r\n\rThree  ";
    assert.equal(cleanText(input), "  One\t  two  \n\nThree  ");
    assert.equal(cleanText(input, { trim: true, normalize: true }), "One two\n\nThree");
    assert.equal(cleanText(" \n\t", { removeEmpty: true }), "");
    assert.equal(cleanText("", { order: "ascending" }), "");
});

test("cleaner deduplicates after trimming and case conversion, retaining first occurrences", () => {
    const input = " Bee \nAnt\nbee\n  \nAnt";
    assert.equal(cleanText(input, {
        trim: true, letterCase: "lower", removeEmpty: true, deduplicate: true
    }), "bee\nant");
    assert.equal(cleanText("bee\nBee\nbee", { deduplicate: true }), "bee\nBee");
});

test("cleaner sorts in either direction with numeric ordering", () => {
    const input = "item10\nitem2\nant";
    assert.equal(cleanText(input, { order: "ascending" }), "ant\nitem2\nitem10");
    assert.equal(cleanText(input, { order: "descending", letterCase: "upper" }), "ITEM10\nITEM2\nANT");
});
