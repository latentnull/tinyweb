const assert = require("node:assert/strict");
const test = require("node:test");
const {
    filterToolCatalog,
    getToolCategories,
    toolCatalog
} = require("../public/toolCatalog.js");

const originalTools = toolCatalog.filter((tool) => !tool.fields);

test("tool catalog filters by keyword and category", () => {
    assert.deepEqual(
        filterToolCatalog("QR", "Utilities", originalTools).map((tool) => tool.id),
        ["qr-code"],
    );
    assert.deepEqual(
        filterToolCatalog("minify", "Developer", originalTools).map((tool) => tool.id),
        ["json-formatter"],
    );
    assert.deepEqual(
        filterToolCatalog("spreadsheet", "Developer", originalTools).map((tool) => tool.id),
        ["csv-json-converter"],
    );
    assert.deepEqual(
        filterToolCatalog("batch", "Images", originalTools).map((tool) => tool.id),
        ["image-compressor", "image-converter"],
    );
    assert.deepEqual(
        filterToolCatalog("rotate", "Documents", originalTools).map((tool) => tool.id),
        ["pdf-merge", "pdf-split"],
    );
    assert.deepEqual(
        filterToolCatalog("sha256", "Security", originalTools).map((tool) => tool.id),
        ["file-hash-checker"],
    );
    assert.deepEqual(
        filterToolCatalog("query", "Developer", originalTools).map((tool) => tool.id),
        ["url-encoder"],
    );
    assert.deepEqual(
        filterToolCatalog("temperature", "Utilities", originalTools).map((tool) => tool.id),
        ["unit-converter"],
    );
    assert.deepEqual(
        filterToolCatalog("server-backed", "All", originalTools).map((tool) => tool.id),
        ["short-link", "clipboard-sharing"],
    );
    assert.deepEqual(
        filterToolCatalog("", "Sharing", originalTools).map((tool) => tool.id),
        ["file-sharing", "clipboard-sharing"],
    );
});

test("tool categories follow catalog order and include All", () => {
    assert.deepEqual(getToolCategories(), [
        "All",
        "Links",
        "Sharing",
        "Developer",
        "Images",
        "Design",
        "Security",
        "Documents",
        "Utilities",
        "Text",
        "Files",
        "Media",
        "Career",
        "Business",
        "Social",
        "Data",
        "PDF",
    ]);
    assert.ok(toolCatalog.every((tool) => tool.id && tool.name && tool.route && tool.processingLabel));
});

test("text tools are searchable and run locally", () => {
    assert.deepEqual(
        filterToolCatalog("", "Text", originalTools).map((tool) => tool.id),
        ["text-counter", "text-cleaner", "replace", "diff", "tags"],
    );
    assert.equal(filterToolCatalog("word count")[0].route, "#counterInput");
    assert.equal(filterToolCatalog("duplicates", "Text")[0].route, "#cleanerInput");
    assert.ok(filterToolCatalog("", "Text").every((tool) => tool.processing === "local"));
});
