const { test } = require("node:test");
const assert = require("node:assert/strict");
const { readFileSync } = require("node:fs");
const { toolCatalog, filterToolCatalog } = require("../public/toolCatalog");
const { fieldSpec } = require("../public/workbench");
const { matchCatalogFile } = require("../public/fileMatches");
const { PDFDocument } = require("pdf-lib");
function tool(name) {
    return toolCatalog.find((t) => t.name === name || t.aliases.includes(name));
}
function run(name, ...values) {
    return tool(name).run(values, {});
}
test("every roadmap entry is searchable and has an up-to-date description", () => {
    const catalog = readFileSync(require.resolve("../ROADMAP.md"), "utf8").split("## Tool catalog")[1];
    const names = new Set();
    for (const line of catalog.split(/\r?\n/)) {
        const [title, description, scope] = line.slice(2).split(" | ");
        if (!line.startsWith("| ") || !scope || title === "Tool" || title === "---") continue;
        const entry = tool(title);
        assert.ok(entry, title);
        assert.ok(!names.has(title), title);
        names.add(title);
        assert.equal(entry.description, description, title);
        assert.ok(filterToolCatalog(title).includes(entry), title);
    }
    assert.equal(names.size, 559);
});
test("new routes are unique, described and connected to executable forms", () => {
    for (const key of ["id", "name", "route", "description"])
        assert.equal(new Set(toolCatalog.map((t) => t[key])).size, toolCatalog.length, key);
    for (const t of toolCatalog.filter((t) => t.fields)) {
        assert.ok(t.fields.length && t.fields.every((f) => fieldSpec(f).label), t.name);
        assert.equal(typeof (t.mount || t.run), "function", t.name);
        assert.equal(t.route, "#" + t.id + "Input");
    }
});
test("suggest file inputs by extension, MIME and text format without opening a file", () => {
    const matches = (name, type = "") =>
        matchCatalogFile(
            {
                name,
                type,
                size: 100,
                text() {
                    assert.fail("read file");
                },
            },
            undefined,
            toolCatalog,
        ).matches;
    assert.ok(matches("a.MP4").includes(tool("Mute Video").id));
    assert.ok(matches("unknown", "image/jpeg").includes(tool("JPG To PNG").id));
    assert.ok(matches("file.json").includes(tool("JSON Flatten").id));
    assert.ok(matches("file.csv").includes(tool("CSV Cleaner").id));
    assert.ok(matches("a.pdf").includes(tool("PDF Page Numbers").id));
    assert.deepEqual(matches("file.unknown"), []);
});
test("UTF-8 byte tools round-trip accented text and non-BMP characters", () => {
    for (const n of [
        "Hex Encoder",
        "Binary Converter",
        "Octal Converter",
        "Base32 Encoder",
        "Unicode Converter",
        "Code Point Converter",
    ]) {
        const value = "Café 🚀";
        assert.equal(run(n, run(n, value, "Encode"), "Decode"), value, n);
    }
    assert.throws(() => run("Binary Converter", "202", "Decode"));
});
test("JSON Pointer paths preserve escaped keys and arrays", () => {
    const input = { "a/b": [{ "~key": 2 }], c: null };
    const flat = run("JSON Flatten", JSON.stringify(input));
    assert.equal(flat["/a~1b/0/~0key"], 2);
    assert.deepEqual(run("JSON Unflatten", JSON.stringify(flat)), input);
    assert.throws(() => run("JSON Unflatten", '{"notPointer":5}'));
});
test("text and data workflows preserve Unicode and order", () => {
    assert.equal(run("Snake Case", "OneTwo café"), "one_two_café");
    assert.deepEqual(run("CSV to JSON", 'a,b\n1,"2,3"'), [{ a: "1", b: "2,3" }]);
    assert.equal(
        run("URL Cleaner", "https://example.org/?utm_campaign=a&v=2#x"),
        "https://example.org/?v=2#x",
    );
    assert.equal(run("Number Base Converter", "ffffffffffffffff", 16, 10), "18446744073709551615");
    assert.equal(run("Length Converter", 1, "km", "m"), "1000 m");
});
test("calendar boundaries include a leap day and ISO week year changes", () => {
    assert.equal(run("Week Number", "2021-01-01").week, 53);
    assert.equal(run("Week Number", "2021-01-01").year, 2020);
    assert.equal(run("Working Days Calculator", "2024-02-28", "2024-03-04", "2024-02-29"), 3);
    assert.equal(run("Duration Calculator", "1h 30m + 2:20:00").seconds, 13800);
});
test("range and subnet arithmetic handles boundary addresses", () => {
    assert.equal(run("Subnet / CIDR Calculator", "192.168.1.255/31").last, "192.168.1.255");
    assert.equal(run("IP Range to CIDR", "0.0.0.0", "255.255.255.255"), "0.0.0.0/0");
    assert.equal(run("IPv6 Calculator", "::1/128").count, "1");
});
test("password-protected text and files round trip and reject incorrect passwords", async () => {
    const text = await run("Encrypt Text", "Test 你好", "one");
    assert.equal(await run("Decrypt Text", text, "one"), "Test 你好");
    await assert.rejects(run("Decrypt Text", text, "two"), /password/);
    let result;
    const ctx = {
        save: (b, name) => {
            result = new File([b], name);
        },
    };
    const original = new File([Uint8Array.of(0, 1, 200, 255)], "a.bin");
    await tool("Encrypt File").run([original, "example"], ctx);
    assert.equal(result.name, "a.bin.enc");
    await tool("Decrypt File").run([result, "example"], ctx);
    assert.equal(result.name, original.name);
    assert.deepEqual(await result.arrayBuffer(), await original.arrayBuffer());
});
test("PDF tools produce readable, correctly ordered documents and reject empty selections", async () => {
    const pdf = await PDFDocument.create();
    pdf.addPage([200, 300]);
    pdf.addPage([400, 500]);
    const file = new File([await pdf.save()], "sample.pdf");
    let output;
    const ctx = { save: (blob) => (output = blob) };
    for (const [name, pages, widths] of [
        ["Reverse PDF Pages", "", [400, 200]],
        ["PDF Duplicate", "1", [200, 200, 400]],
        ["Delete PDF Pages", "2", [200]],
        ["PDF Extract", "2,1", [400, 200]],
    ]) {
        await tool(name).run([file, pages], ctx);
        const parsed = await PDFDocument.load(await output.arrayBuffer());
        assert.deepEqual(
            parsed.getPages().map((p) => p.getWidth()),
            widths,
        );
    }
    await assert.rejects(tool("Delete PDF Pages").run([file, "1-2"], ctx), /Keep at least one/);
});

test("WAV depth changes the PCM header and encoded sample width", async () => {
    const { wav } = require("../public/fileTools");
    const samples = Float32Array.of(-1, 0, 1);
    const source = {
        length: 3,
        duration: 1,
        sampleRate: 3,
        numberOfChannels: 1,
        getChannelData: () => samples,
    };
    for (const bits of [16, 24, 32]) {
        const bytes = Buffer.from(await wav(source, 0, 1, bits).arrayBuffer());
        assert.equal(bytes.readUInt16LE(34), bits);
        assert.equal(bytes.readUInt32LE(40), (3 * bits) / 8);
        assert.equal(bytes.readIntLE(44, bits / 8), -(2 ** (bits - 1)));
        assert.equal(bytes.readIntLE(44 + bits / 4, bits / 8), 2 ** (bits - 1) - 1);
    }
});
