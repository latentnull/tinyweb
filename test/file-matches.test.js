const test = require("node:test");
const assert = require("node:assert/strict");
const { matchFile, textOptions } = require("../public/fileMatches");
const { toolCatalog } = require("../public/toolCatalog");

const MB = 1024 * 1024;
const file = (name, type = "", size = 100) => ({ name, type, size });

test("the finder matches the catalog from metadata alone, including extension-only files", () => {
    for (const [input, ids] of [
        [file("no extension", "image/webp"), ["image-compressor", "image-converter", "image-resizer"]],
        [file("photo.JpEg"), ["image-compressor", "image-converter", "image-resizer"]],
        [file("notes.PDF", "application/octet-stream"), ["pdf-merge", "pdf-split"]],
        [file("things.ZIP"), ["zip"]],
        [file("sound.wav"), ["audio"]],
        [file("screen", "video/webm"), ["video"]],
        [file("music.webm", "audio/webm"), ["audio"]],
        [file("export", "application/json; charset=UTF-8"), ["json-formatter", "csv-json-converter"]],
        [file("report.CSV", "text/plain"), ["csv-json-converter"]],
        [file("query.sql"), ["code"]],
        [file("site.html"), ["markup"]],
        [file("readme.md"), ["text-counter", "text-cleaner"]],
    ]) {
        const metadata = new Proxy(input, {
            get(target, property) {
                assert.ok(["size", "type", "name"].includes(property), "unexpected file access");
                return target[property];
            },
        });
        const { matches, general } = matchFile(metadata);
        assert.deepEqual(matches.slice(0, ids.length), ids, input.name);
        for (const id of [...matches, ...general])
            assert.ok(
                toolCatalog.some((t) => t.id === id),
                id,
            );
    }
});

test("unknown, empty and oversized files have a clear no-match path", () => {
    const unknown = matchFile(file("data.bin", "application/octet-stream"));
    assert.deepEqual(unknown.matches, []);
    assert.deepEqual(unknown.general, ["zip", "file-hash-checker", "file-sharing"]);
    for (const [name, size] of [
        ["empty.txt", 0],
        ["file.png", 41 * MB],
        ["file.pdf", 51 * MB],
        ["file.zip", 52 * MB],
        ["file.wav", 26 * MB],
        ["file.json", 2 * MB],
    ]) {
        const result = matchFile(file(name, "", size));
        assert.deepEqual(result.matches, []);
        assert.ok(result.note.length, name);
    }
    assert.deepEqual(matchFile(file("data.unknown", "", 3 * 1024 * MB)).general, []);
    const large = file("data.bin", "", 60 * MB);
    assert.ok(!matchFile(large).general.includes("file-sharing"));
    assert.ok(matchFile(large, 100 * MB).general.includes("file-sharing"));
});

test("text imports configure the selected tool for the chosen file", () => {
    assert.equal(textOptions("csv-json-converter", "tsv").csvDelimiter, "\t");
    assert.equal(textOptions("csv-json-converter", "json").csvDirection, "json-csv");
    assert.equal(textOptions("code", "css").codeLanguage, "CSS");
    assert.equal(textOptions("markup", "svg").markupLanguage, "XML");
});
