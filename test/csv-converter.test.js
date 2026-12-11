const assert = require("node:assert/strict");
const test = require("node:test");
const {
    csvToJson,
    jsonToCsv,
    parseCsv
} = require("../public/csvConverter.js");

test("CSV parser handles headers, CRLF, quoted delimiters, and escaped quotes", () => {
    const csv = 'name,notes\r\nAva,"likes, commas"\r\nKai,"said ""hello"""';
    assert.deepEqual(csvToJson(csv), [
        { name: "Ava", notes: "likes, commas" },
        { name: "Kai", notes: 'said "hello"' }
    ]);
});

test("CSV parser preserves newlines inside quoted fields and supports custom delimiters", () => {
    assert.deepEqual(parseCsv('name;note\r\nAva;"first line\nsecond line"', ";"), [
        ["name", "note"],
        ["Ava", "first line\nsecond line"]
    ]);
    assert.deepEqual(csvToJson("Ava\t30\nKai\t31", { delimiter: "\t", hasHeader: false }), [
        { column1: "Ava", column2: "30" },
        { column1: "Kai", column2: "31" }
    ]);
});

test("CSV parser strips a UTF-8 byte-order mark from the first header", () => {
    assert.deepEqual(csvToJson("\uFEFFname,age\nAva,30"), [{ name: "Ava", age: "30" }]);
});

test("CSV conversion rejects malformed quotes, duplicate headers, and ragged rows", () => {
    assert.throws(() => parseCsv('"open field'), /unclosed quoted field/);
    assert.throws(() => parseCsv('bad"quote,value'), /Unexpected quote/);
    assert.throws(() => parseCsv('"quoted"tail,value'), /Unexpected character/);
    assert.throws(() => csvToJson("name,name\nAva,Kai"), /must be unique/);
    assert.throws(() => csvToJson("name,age\nAva"), /same number of columns/);
});

test("CSV conversion supports headerless rows and empty header validation", () => {
    assert.deepEqual(csvToJson("a,b\nc,d", { hasHeader: false }), [
        { column1: "a", column2: "b" },
        { column1: "c", column2: "d" }
    ]);
    assert.throws(() => csvToJson(",age\nAva,30"), /cannot be empty/);
});

test("JSON to CSV escapes delimiters, quotes, newlines, and missing values", () => {
    const json = [
        { name: "Ava, Lee", note: 'said "hi"', address: "one\ntwo" },
        { name: "Kai", extra: 4 }
    ];
    assert.equal(
        jsonToCsv(json),
        'name,note,address,extra\r\n"Ava, Lee","said ""hi""","one\ntwo",\r\nKai,,,4'
    );
    assert.equal(jsonToCsv(json, { includeHeader: false }), '"Ava, Lee","said ""hi""","one\ntwo",\r\nKai,,,4');
});

test("JSON to CSV supports alternate delimiters, arrays, and nested values", () => {
    assert.equal(
        jsonToCsv([{ label: "alpha", data: [1, 2] }], { delimiter: ";" }),
        "label;data\r\nalpha;[1,2]"
    );
    assert.equal(
        jsonToCsv([["first", "second"], ["third"]], { includeHeader: false }),
        "first,second\r\nthird,"
    );
});

test("JSON to CSV validates input and delimiter", () => {
    assert.throws(() => jsonToCsv("not json"), /Invalid JSON/);
    assert.throws(() => jsonToCsv([]), /non-empty array/);
    assert.throws(() => jsonToCsv([{}]), /at least one column/);
    assert.throws(() => jsonToCsv([[]]), /at least one column/);
    assert.throws(() => jsonToCsv([{ a: 1 }, ["mixed"]]), /all be objects or all be arrays/);
    assert.throws(() => jsonToCsv([{ a: 1 }], { delimiter: "::" }), /single valid CSV delimiter/);
});
