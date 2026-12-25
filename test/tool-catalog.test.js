const assert = require("node:assert/strict");
const test = require("node:test");
const {
    filterToolCatalog,
    getToolCategories,
    toolCatalog
} = require("../public/toolCatalog.js");

test("tool catalog filters by keyword and category", () => {
    assert.deepEqual(filterToolCatalog("QR", "Utilities").map(tool => tool.id), ["qr-code"]);
    assert.deepEqual(filterToolCatalog("minify", "Developer").map(tool => tool.id), ["json-formatter"]);
    assert.deepEqual(filterToolCatalog("spreadsheet", "Developer").map(tool => tool.id), ["csv-json-converter"]);
    assert.deepEqual(filterToolCatalog("batch", "Images").map(tool => tool.id), [
        "image-compressor",
        "image-converter"
    ]);
    assert.deepEqual(filterToolCatalog("rotate", "Documents").map(tool => tool.id), [
        "pdf-merge",
        "pdf-split"
    ]);
    assert.deepEqual(filterToolCatalog("sha256", "Security").map(tool => tool.id), ["file-hash-checker"]);
    assert.deepEqual(filterToolCatalog("query", "Developer").map(tool => tool.id), ["url-encoder"]);
    assert.deepEqual(filterToolCatalog("temperature", "Utilities").map(tool => tool.id), ["unit-converter"]);
    assert.deepEqual(filterToolCatalog("server-backed").map(tool => tool.id), [
        "short-link",
        "clipboard-sharing"
    ]);
    assert.deepEqual(filterToolCatalog("", "Sharing").map(tool => tool.id), [
        "file-sharing",
        "clipboard-sharing"
    ]);
});

test("tool categories follow catalog order and include All", () => {
    assert.deepEqual(getToolCategories(), ["All", "Links", "Sharing", "Developer", "Images", "Design", "Security", "Documents", "Utilities", "Text", "Files", "Media", "Career", "Business", "Social"]);
    assert.ok(toolCatalog.every(tool => tool.id && tool.name && tool.route && tool.processingLabel));
});

test("text tools are searchable and run locally", () => {
    assert.deepEqual(filterToolCatalog("", "Text").map(tool => tool.id), ["text-counter", "text-cleaner", "replace", "diff", "tags"]);
    assert.equal(filterToolCatalog("word count")[0].route, "#counterInput");
    assert.equal(filterToolCatalog("duplicates", "Text")[0].route, "#cleanerInput");
    assert.ok(filterToolCatalog("", "Text").every(tool => tool.processing === "local"));
});
