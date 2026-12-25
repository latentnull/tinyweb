const { test } = require("node:test");
const { once } = require("node:events");
const { readFileSync } = require("node:fs");
const assert = require("node:assert/strict");
const { chromium } = require("playwright");
const app = require("../src/app");
const { toolCatalog, extraTools } = require("../public/toolCatalog");

test("local utility cards", async (t) => {
    const server = app.listen(0, "127.0.0.1");
    t.after(() => server.close());
    await once(server, "listening");
    const origin = "http://127.0.0.1:" + server.address().port;
    const browser = await chromium.launch();
    t.after(() => browser.close());
    for (const width of [1366, 390, 320]) {
        await t.test(width + "px", async (t) => {
            const p = await browser.newPage({
                viewport: { width, height: 850 },
                reducedMotion: "reduce",
            });
            t.after(() => p.close());
            const errors = [];
            p.on("pageerror", (error) => errors.push(error.message));
            await p.route("**/*", (route) => {
                const url = new URL(route.request().url());
                if (url.origin !== origin) return route.abort();
                if (url.pathname === "/api/auth/me") return route.fulfill({ json: { user: null } });
                if (route.request().method() !== "GET") {
                    errors.push(url.pathname);
                    return route.abort();
                }
                return route.continue();
            });
            p.setDefaultTimeout(8000);
            await p.goto(origin);
            if (width === 390) await p.click("#themeToggle");
            assert.equal(await p.locator(".toolCatalogItem").count(), toolCatalog.length);
            for (const tool of toolCatalog) {
                await p
                    .locator('.toolCatalogItem[data-tool-id="' + tool.id + '"]')
                    .evaluate((el) => el.click());
                assert.equal(await p.evaluate(() => document.activeElement.id), tool.route.slice(1));
            }
            await checkForms(p);
            await checkMedia(p);
            const overflow = await p
                .locator(".extraCard, .extraBody, .extraGroup, .extraField")
                .evaluateAll((nodes) =>
                    nodes
                        .filter((x) => x.scrollWidth > x.clientWidth + 2)
                        .map((x) => x.closest(".extraCard").dataset.toolId),
                );
            assert.deepEqual(overflow, []);
            for (const tool of extraTools) {
                const card = p.locator('.extraCard[data-tool-id="' + tool.id + '"]');
                await card.getByRole("button", { name: "Reset", exact: true }).click();
                assert.equal(await p.evaluate(() => document.activeElement.id), tool.route.slice(1));
            }
            assert.deepEqual(errors, []);
        });
    }
});

async function checkForms(p) {
    const card = (id) => p.locator('.extraCard[data-tool-id="' + id + '"]');
    const btn = (id, label) => card(id).getByRole("button", { name: label, exact: true });
    const run = async (id, label, re) => {
        await btn(id, label).click();
        await p.waitForFunction(({ id }) => document.getElementById(id + "Result").value.length > 0, {
            id,
        });
        assert.match(await p.inputValue("#" + id + "Result"), re);
    };

    await p.fill("#replaceText", "hello 21");
    await p.fill("#replacePattern", "(\\d+)");
    await p.fill("#replaceWith", "[$1]");
    await p.check("#replaceRegex");
    await run("replace", "Replace all", /\[21\]/);
    await p.fill("#diffBefore", "a\nb");
    await p.fill("#diffAfter", "a\nc");
    await run("diff", "Compare lines", /\+ c/);
    await p.fill("#tagsText", "#Orange,#blue,orange");
    assert.equal(await p.inputValue("#tagsResult"), "#blue #orange");
    await btn("gradient", "Add color").click();
    await p.selectOption("#gradientType", "Radial");
    assert.match(await p.inputValue("#gradientResult"), /radial/);
    await btn("shadow", "Add layer").click();
    assert.match(await p.inputValue("#shadowResult"), /,/);
    await btn("shadow", "Remove").first().click();
    assert.equal(await p.locator("#shadowX").count(), 1);

    await p.fill("#resumeName", "Test Name");
    await p.selectOption("#resumeStyle", "Classic");
    assert.equal(await p.textContent(".classic h2"), "Test Name");
    await p.evaluate(
        () =>
            (window.print = () => {
                window.preview =
                    document.querySelector("#printSheet").innerText ||
                    document.querySelector("#printSheet").textContent;
            }),
    );
    await btn("resume", "Print / PDF").click();
    assert.match(await p.evaluate(() => window.preview), /Test Name/);
    await card("invoice").getByLabel("Unit price").fill("100");
    await p.fill("#invoiceDiscount", "10");
    await p.fill("#invoiceTax", "10");
    assert.match(await p.textContent(".billTotal"), /99.00/);
    await btn("invoice", "Add item").click();
    await btn("invoice", "Save draft").click();
    await btn("invoice", "Reset").click();
    await btn("invoice", "Load draft").click();
    assert.match(await p.textContent(".billTotal"), /99.00/);
    await btn("invoice", "Delete draft").click();
    await p.fill("#postText", "abc #web @test");
    await p.selectOption("#postPlatform", "Custom");
    await p.fill("#postLimit", "3");
    assert.equal(await p.inputValue("#postResult"), "abc");

    for (const [id, lang, sample, re] of [
        ["markup", "HTML", "<p>hi</p>", /hi/],
        ["markup", "XML", "<a><b>hi</b></a>", /hi/],
        ["code", "SQL", "select * from users", /SELECT/],
        ["code", "CSS", "p{color:red}", /color: red/],
    ]) {
        await p.selectOption("#" + id + "Language", lang);
        await p.fill("#" + id + "Text", sample);
        await run(id, "Check and format", re);
    }
    await p.fill("#regexPattern", "(ab)");
    await p.fill("#regexText", "abc");
    await run("regex", "Test pattern", /groups/);
    await run("uuid", "Generate UUIDs", /^[a-f0-9-]{36}$/);
    await p.fill("#jwtText", "e30.eyJ4IjoxfQ.");
    await run("jwt", "Decode token", /payload/);

    await p.fill("#markupText", "<foo></bar>");
    await btn("markup", "Check and format").click();
    await card("markup").locator(".statusMessage.error").waitFor();
    assert.equal(await p.inputValue("#markupResult"), "");
    await p.fill("#regexPattern", "[");
    await btn("regex", "Test pattern").click();
    await card("regex").locator(".statusMessage.error").waitFor();
}
async function checkMedia(p) {
    const card = (id) => p.locator('.extraCard[data-tool-id="' + id + '"]');
    const btn = (id, label) => card(id).getByRole("button", { name: label, exact: true });

    const download = async (id, label) => {
        const [d] = await Promise.all([p.waitForEvent("download"), btn(id, label).click()]);
        return readFileSync(await d.path());
    };
    await p.setInputFiles("#zipFiles", [
        { name: "a.txt", mimeType: "text/plain", buffer: Buffer.from("apple") },
        { name: "b.txt", mimeType: "text/plain", buffer: Buffer.from("berry") },
    ]);
    const zip = await download("zip", "Create ZIP");
    await p.setInputFiles("#zipArchive", {
        name: "sample.zip",
        mimeType: "application/zip",
        buffer: zip,
    });
    await p.waitForSelector(".archiveList button");
    const [d] = await Promise.all([p.waitForEvent("download"), btn("zip", "Extract").last().click()]);
    assert.equal(readFileSync(await d.path(), "utf8"), "berry");

    const samples = Float32Array.from({ length: 44100 }, (_, i) => Math.sin(i / 220));
    const blob = require("../public/fileTools").wav(
        {
            sampleRate: 44100,
            numberOfChannels: 1,
            duration: 1,
            length: 44100,
            getChannelData: () => samples,
        },
        0,
        1,
    );
    await p.setInputFiles("#audioFile", {
        name: "test.wav",
        mimeType: "audio/wav",
        buffer: Buffer.from(await blob.arrayBuffer()),
    });
    await p.fill("#audioStart", "0.25");
    await p.fill("#audioEnd", "0.75");
    await btn("audio", "Play selection").click();
    const wav = await download("audio", "Export WAV");
    assert.equal(wav.length - 44, wav.readUInt32LE(24));

    await p.evaluate(async () => {
        const canvas = document.createElement("canvas");
        canvas.width = 320;
        canvas.height = 180;
        const context = canvas.getContext("2d");
        const stream = canvas.captureStream(10);
        const recorder = new MediaRecorder(stream, { mimeType: "video/webm;codecs=vp8" });
        const parts = [];
        recorder.ondataavailable = (e) => parts.push(e.data);
        const done = new Promise((resolve) => (recorder.onstop = resolve));
        recorder.start();
        for (let i = 0; i < 12; i++) {
            context.fillStyle = i % 2 ? "green" : "red";
            context.fillRect(0, 0, 320, 180);
            await new Promise((r) => setTimeout(r, 100));
        }
        recorder.stop();
        await done;
        stream.getTracks().forEach((t) => t.stop());
        const data = new DataTransfer();
        data.items.add(new File(parts, "test.webm", { type: "video/webm" }));
        const input = document.querySelector("#videoFile");
        input.files = data.files;
        input.dispatchEvent(new Event("change"));
    });
    await p.fill("#videoTime", "0.3");
    await p.press("#videoTime", "Tab");
    const png = await download("video", "Capture PNG");
    assert.equal(png.readUInt32BE(16), 320);
    assert.equal(png.readUInt32BE(20), 180);

    assert.ok(Math.abs((await p.locator("video").evaluate((v) => v.currentTime)) - 0.3) < 0.02);
}
