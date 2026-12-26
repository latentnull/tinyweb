const { test } = require("node:test");
const { once } = require("node:events");
const { readFileSync } = require("node:fs");
const assert = require("node:assert/strict");
const { chromium } = require("playwright");
const app = require("../src/app");
const { toolCatalog, extraTools, getToolCategories } = require("../public/toolCatalog");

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
                reducedMotion: width === 1366 ? "no-preference" : "reduce",
                hasTouch: width < 500,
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
            await checkThemes(p, width);
            await checkModel(p, width);
            await checkDashboard(p, width);
            await checkScenes(p, width);
            await checkFinder(p);
            await checkHeader(p, width);
            for (const name of getToolCategories().slice(1)) {
                const group = toolCatalog.filter((t) => t.category === name);
                const action = width < 500 ? "tap" : "click";
                await p[action]("#allTools");
                await p[action]('[aria-controls="options-' + name.toLowerCase() + '"]');
                await p[action]('#toolGroups a[data-tool-id="' + group[0].id + '"]');
                assert.equal(await p.evaluate(() => document.activeElement.id), group[0].route.slice(1));
                const failures = await p.evaluate(
                    (tools) => {
                        const issues = [];
                        for (const { id, route } of tools) {
                            const entry = document.querySelector('#toolGroups a[data-tool-id="' + id + '"]');
                            document.querySelector("#allTools").click();
                            entry.closest(".menuGroup").querySelector("button").click();
                            if (!entry.getClientRects().length) issues.push(id + " hidden");
                            entry.click();
                            if (
                                !document.querySelector("#toolsMenu").hidden ||
                                document.activeElement.id !== route.slice(1) ||
                                !document.querySelector(route).getClientRects().length
                            )
                                issues.push(id + " focus");
                            if (document.documentElement.scrollWidth > innerWidth + 1)
                                issues.push(id + " overflow");
                        }
                        return issues;
                    },
                    group.map(({ id, route }) => ({ id, route })),
                );
                assert.deepEqual(failures, []);
            }
            await checkForms(p);
            await checkMedia(p);
            await checkMergePreview(p);
            await require("./roadmap.cjs")(p);
            const overflow = await p
                .locator(".extraCard, .extraBody, .extraGroup, .extraField")
                .evaluateAll((nodes) =>
                    nodes
                        .filter((x) => x.scrollWidth > x.clientWidth + 2)
                        .map((x) => x.closest(".extraCard").dataset.toolId),
                );
            assert.deepEqual(overflow, []);
            for (const tool of extraTools) {
                await openTool(p, tool.id);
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

    await openTool(p, "replace");
    await p.fill("#replaceText", "hello 21");
    await p.fill("#replacePattern", "(\\d+)");
    await p.fill("#replaceWith", "[$1]");
    await p.check("#replaceRegex");
    await run("replace", "Replace all", /\[21\]/);
    await openTool(p, "diff");
    await p.fill("#diffBefore", "a\nb");
    await p.fill("#diffAfter", "a\nc");
    await run("diff", "Compare lines", /\+ c/);
    await openTool(p, "tags");
    await p.fill("#tagsText", "#Orange,#blue,orange");
    assert.equal(await p.inputValue("#tagsResult"), "#blue #orange");
    await openTool(p, "gradient");
    await btn("gradient", "Add color").click();
    await p.selectOption("#gradientType", "Radial");
    assert.match(await p.inputValue("#gradientResult"), /radial/);
    await openTool(p, "shadow");
    await btn("shadow", "Add layer").click();
    assert.match(await p.inputValue("#shadowResult"), /,/);
    await btn("shadow", "Remove").first().click();
    assert.equal(await p.locator("#shadowX").count(), 1);

    await openTool(p, "resume");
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
    await openTool(p, "invoice");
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
    await openTool(p, "post");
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
        await openTool(p, id);
        await p.selectOption("#" + id + "Language", lang);
        await p.fill("#" + id + "Text", sample);
        await run(id, "Check and format", re);
    }
    await openTool(p, "regex");
    await p.fill("#regexPattern", "(ab)");
    await p.fill("#regexText", "abc");
    await run("regex", "Test pattern", /groups/);
    await openTool(p, "uuid");
    await run("uuid", "Generate UUIDs", /^[a-f0-9-]{36}$/);
    await openTool(p, "jwt");
    await p.fill("#jwtText", "e30.eyJ4IjoxfQ.");
    await run("jwt", "Decode token", /payload/);

    await openTool(p, "markup");
    await p.fill("#markupText", "<foo></bar>");
    await btn("markup", "Check and format").click();
    await card("markup").locator(".statusMessage.error").waitFor();
    assert.equal(await p.inputValue("#markupResult"), "");
    await openTool(p, "regex");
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
    await openTool(p, "zip");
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
    await openTool(p, "audio");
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

    await openTool(p, "video");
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

async function openTool(p, id) {
    const route = toolCatalog.find((tool) => tool.id === id).route;
    await p.evaluate((route) => {
        location.hash = route;
    }, route);
    await p.locator(route).waitFor({ state: "visible" });
}

async function checkModel(p, width) {
    const categories = getToolCategories().slice(1);
    const dialog = p.locator("#modelDialog");
    assert.equal(await p.locator("#sidebar, #sceneRail, .modelKey").count(), 0);
    for (const [i, name] of categories.entries()) {
        const box = await p.locator("#orbit").boundingBox();
        const a = (2 * Math.PI * i) / categories.length;
        const x = box.x + box.width * (0.5 + 0.397 * Math.sin(a));
        const y = box.y + box.height * (0.5 - 0.397 * Math.cos(a));
        if (width < 500) await p.touchscreen.tap(x, y);
        else {
            await p.mouse.move(x, y);
            assert.ok((await p.textContent("#modelHint")).startsWith(name), name + " did not highlight");
            await p.mouse.click(x, y);
        }
        assert.equal(await dialog.locator(".categoryName").textContent(), name);
        const tools = toolCatalog.filter((t) => t.category === name);
        assert.deepEqual(
            await dialog.locator(".toolCatalogItem").evaluateAll((links) => links.map((link) => link.hash)),
            tools.map((t) => t.route),
        );
        await dialog.locator(".toolCatalogItem").first().click();
        assert.equal(await p.locator(tools[0].route).isVisible(), true);
        await p.locator("#footer a[href='#home']").evaluate((el) => el.click());
    }
    await p.locator("#ringControl").focus();
    await p.keyboard.press("ArrowRight");
    await p.keyboard.press("Enter");
    assert.equal(await dialog.locator(".categoryName").textContent(), categories[1]);
    await p.keyboard.press("Escape");
    assert.equal(await dialog.isVisible(), false);
    assert.equal(await p.evaluate(() => document.activeElement.id), "ringControl");
}

async function checkHeader(p, width) {
    const hash = await p.evaluate(() => location.hash);
    const button = p.locator("#allTools");
    const menu = p.locator("#toolsMenu");
    await button.focus();
    await p.keyboard.press("Enter");
    assert.equal(await button.getAttribute("aria-expanded"), "true");
    assert.equal(await p.evaluate(() => location.hash), hash);
    assert.equal(await menu.locator(".groupTitle").count(), getToolCategories().length - 1);
    assert.equal(await menu.locator(".toolOption").count(), toolCatalog.length);
    assert.ok(
        await menu.evaluate(
            (el) => el.scrollWidth <= el.clientWidth && el.getBoundingClientRect().bottom <= innerHeight,
        ),
    );
    assert.equal(await menu.locator(".toolOption:visible").count(), 0);
    const developer = menu.locator('[aria-controls="options-developer"]');
    await developer.click();
    assert.deepEqual(
        await menu.locator(".toolOption:visible").evaluateAll((links) => links.map((a) => a.hash)),
        toolCatalog.filter((t) => t.category === "Developer").map((t) => t.route),
    );
    await developer.click();
    assert.equal(await menu.locator(".toolOption:visible").count(), 0);
    await p.keyboard.press("Escape");
    assert.equal(await p.evaluate(() => document.activeElement.id), "allTools");
    await p.keyboard.press("ArrowDown");
    await p.keyboard.press("ArrowRight");
    assert.equal(await p.evaluate(() => document.activeElement.hash), toolCatalog[0].route);
    await p.keyboard.press("ArrowLeft");
    await p.keyboard.press("End");
    await p.keyboard.press("ArrowRight");
    const lastRoute = await menu.locator(".toolOption:visible").first().getAttribute("href");
    await p.keyboard.press("Enter");
    await p.locator(lastRoute).waitFor();
    assert.equal(await menu.isVisible(), false);
    await button.focus();
    await p.keyboard.press("/");
    assert.equal(await p.evaluate(() => document.activeElement.id), "toolSearch");
    await p.fill("#toolSearch", "no-result-12345");
    assert.match(await p.textContent("#searchResults"), /No tools found/);
    await p.fill("#toolSearch", "json");
    await p.keyboard.press("ArrowDown");
    assert.equal(await p.evaluate(() => document.activeElement.hash), "#jsonInput");
    await p.keyboard.press("ArrowDown");
    await p.keyboard.press("ArrowUp");
    await p.keyboard.press("Enter");
    await p.locator("#jsonInput").waitFor();
    if (width < 500) {
        await p.tap("#mobileSearch");
        await p.fill("#toolSearch", "word count");
        await p.tap('#searchResults a[href="#counterInput"]');
        await p.locator("#counterInput").waitFor();
        await p.tap("#mobileSearch");
        await p.tap("#closeSearch");
        assert.equal(await p.locator("#toolSearch").isVisible(), false);
        await p.tap("#allTools");
        await p.tap('[aria-controls="options-images"]');
        await p.tap('#toolsMenu a[href="#category/images"]');
        await p.locator("#directory").waitFor();
        assert.equal(
            await p.locator("#directory .toolCatalogItem").count(),
            toolCatalog.filter((t) => t.category === "Images").length,
        );
    }
    await p.click(".siteHeader .brand");
}

async function checkScenes(p, width) {
    const categories = getToolCategories().slice(1);
    const count = categories.length;
    const step = await p.evaluate((n) => (document.documentElement.scrollHeight - innerHeight) / n, count);
    const go = async (i) => {
        await p.waitForFunction(
            (name) =>
                name
                    ? !document.querySelector("#scene").hidden &&
                      document.querySelector("#sceneTitle").textContent === name
                    : document.querySelector("#scene").hidden,
            categories[i - 1] || null,
        );
    };
    await p.mouse.move(10, 200);
    await p.mouse.wheel(0, step);
    for (const [i, name] of categories.entries()) {
        if (i) await p.evaluate((y) => window.scrollTo(0, y), step * (i + 1));
        await go(i + 1);
        assert.equal(await p.textContent("#sceneTitle"), name);
        assert.equal(await p.locator("#experience").evaluate((e) => e.getBoundingClientRect().top), 0);
        assert.equal(await p.locator("#dropBox").evaluate((e) => e.inert), true);
        assert.deepEqual(
            await p.locator("#sceneList a").evaluateAll((links) => links.map((link) => link.hash)),
            toolCatalog.filter((t) => t.category === name).map((t) => t.route),
        );
        assert.ok(
            await p
                .locator("#scene")
                .evaluate((e) => e.scrollWidth <= e.clientWidth + 1 && e.scrollHeight <= e.clientHeight + 1),
            name,
        );
    }
    await p.keyboard.press("Home");
    await go(0);
    await p.keyboard.press("ArrowDown");
    await go(1);
    await p.keyboard.press("PageDown");
    await go(2);
    await p.keyboard.press("ArrowUp");
    await go(1);
    await p.locator("#sceneList a").first().click();
    await p.locator("#urlInput").waitFor();
    await p.goBack();
    await go(1);
    await p.keyboard.press("End");
    await go(count);
    await p.keyboard.press("Home");
    await go(0);
}

async function checkRetainedSelection(p, name, type) {
    const picker = p.locator("#picker");
    const info = await p.textContent("#pickerName");
    assert.ok(info.includes(name) && info.toLowerCase().includes(type));
    const labels = await p.locator("#suggestions button").allTextContents();
    await p.evaluate(() => window.scrollTo(0, innerHeight * 2));
    await p.locator("#scene").waitFor();
    assert.equal(await picker.isVisible(), false);
    await p.evaluate(() => window.scrollTo(0, 0));
    await picker.waitFor();
    assert.equal(await p.textContent("#pickerName"), info);
    assert.deepEqual(await p.locator("#suggestions button").allTextContents(), labels);
    assert.equal(await p.textContent("#pickFile strong"), "Change file");
}

async function checkFinder(p) {
    const fileChoice = p.waitForEvent("filechooser");
    await p.focus("#pickFile");
    await p.keyboard.press("Enter");
    await (
        await fileChoice
    ).setFiles({
        name: "opaque.unknown",
        mimeType: "application/octet-stream",
        buffer: Buffer.from("abc"),
    });
    await checkRetainedSelection(p, "opaque.unknown", "application/octet-stream");
    assert.equal(await p.textContent("#pickerTitle"), "No matching tools");
    assert.equal(await p.locator("#suggestions > button").count(), 0);
    await p.keyboard.press("Escape");
    assert.equal(await p.evaluate(() => document.activeElement.id), "pickFile");
    await p.evaluate(() => {
        const data = new DataTransfer();
        const file = new File(['{"answer":42}'], "answer.JSON");
        window.fileReads = 0;
        for (const method of ["text", "slice", "stream", "arrayBuffer"]) {
            file[method] = (...args) => {
                window.fileReads++;
                return File.prototype[method].apply(file, args);
            };
        }
        data.items.add(file);
        document
            .querySelector("#dropBox")
            .dispatchEvent(new DragEvent("drop", { dataTransfer: data, bubbles: true }));
    });
    await p.locator("#picker").waitFor();
    assert.equal(await p.locator("dialog[open]").count(), 0);
    assert.equal(await p.evaluate(() => document.activeElement.id), "pickerTitle");
    await checkRetainedSelection(p, "answer.JSON", "json");
    await p.focus("#pickerTitle");
    await p.keyboard.press("ArrowDown");
    await p.keyboard.press("ArrowDown");
    assert.match(await p.evaluate(() => document.activeElement.textContent), /Convert CSV and JSON/);
    assert.equal(await p.evaluate(() => window.fileReads), 0);
    await p.keyboard.press("Enter");
    await p.locator("#csvInput").waitFor();
    assert.equal(await p.inputValue("#csvDirection"), "json-csv");
    assert.equal(await p.inputValue("#csvInput"), '{"answer":42}');
    assert.equal(await p.evaluate(() => window.fileReads), 1);
    await p.locator("#footer a[href='#home']").evaluate((el) => el.click());
}

async function checkDashboard(p, width) {
    async function checkPrompt(label) {
        await p.evaluate(() => document.fonts.ready);
        const prompt = p.locator("#pickFile strong");
        assert.equal(await prompt.textContent(), label);
        assert.ok(
            await prompt.evaluate((el) => {
                const text = document.createRange();
                text.selectNodeContents(el);
                const bounds = el.getBoundingClientRect(),
                    ink = text.getBoundingClientRect();
                return (
                    ink.left > bounds.left + 1 &&
                    ink.right < bounds.right - 1 &&
                    text.getClientRects().length === 1
                );
            }),
            label + " must fit with room for glyph overhang",
        );
    }
    await checkPrompt("Drop your files");
    assert.equal(await p.locator("#pickFile svg").count(), 1);
    const motion = p.locator(".siteHeader #motion");
    assert.equal(await p.locator("#explore,#sceneNumber,#nextScene,#previousScene").count(), 0);
    async function isMoving() {
        return p.locator("#rings").evaluate(async (canvas) => {
            await new Promise(requestAnimationFrame);
            const start = canvas.toDataURL();
            await new Promise((resolve) => setTimeout(resolve, 200));
            return start !== canvas.toDataURL();
        });
    }
    assert.equal(await isMoving(), true);
    assert.equal(await motion.getAttribute("aria-label"), "Pause animation");
    await motion.focus();
    await p.keyboard.press("Space");
    assert.equal(await motion.getAttribute("aria-label"), "Play animation");
    assert.equal(await isMoving(), false);
    const frame = () => p.locator("#rings").evaluate((canvas) => canvas.toDataURL());
    const still = await frame();
    const bounds = await p.locator("#orbit").boundingBox();
    for (const fraction of [0.1, 0.29, 0.72, 0.9]) {
        await p.mouse.move(bounds.x + bounds.width * fraction, bounds.y + bounds.height * 0.5);
        await p.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))));
        assert.ok(still === (await frame()), "Pointer changed the paused ring");
    }
    await p.reload();
    assert.equal(await motion.getAttribute("aria-label"), "Pause animation");
    assert.equal(await isMoving(), true);
    if (width < 500) await p.click("#mobileSearch");
    else await p.keyboard.press("/");
    assert.equal(await p.evaluate(() => document.activeElement.id), "toolSearch");
    await p.fill("#toolSearch", "word count");
    await p.press("#toolSearch", "Enter");
    await p.fill("#counterInput", "one two");
    await p.click("#detailHeading .star");
    await p.locator("#footer a[href='#home']").evaluate((el) => el.click());
    await p.click("#allTools");
    await p.click('#toolsMenu a[href="#favorites"]');
    await p.click('#directory a[href="#counterInput"]');
    assert.equal(await p.inputValue("#counterInput"), "one two");
    await p.click("#detailHeading .star");
    await p.locator("#footer a[href='#home']").evaluate((el) => el.click());
    const choose = p.waitForEvent("filechooser");
    if (width < 500) await p.tap("#pickFile");
    else await p.click("#pickFile");
    await (
        await choose
    ).setFiles({
        name: "sample.png",
        mimeType: "image/png",
        buffer: Buffer.from("example"),
    });
    await checkRetainedSelection(p, "sample.png", "image/png");
    assert.equal(
        await p.locator("#suggestions > button").count(),
        3 +
            toolCatalog.filter((t) =>
                t.accept?.split(",").some((v) => ["image/png", "image/*", ".png"].includes(v)),
            ).length,
    );
    assert.equal(
        await p.locator(".generalActions button").count(),
        3 + toolCatalog.filter((t) => t.accept === "").length,
    );
    await p.waitForFunction(() => {
        const ring = document.querySelector("#orbit").getBoundingClientRect();
        const menu = document.querySelector("#picker").getBoundingClientRect();
        return (
            menu.right <= innerWidth && (innerWidth < 500 ? ring.bottom <= menu.top : ring.right <= menu.left)
        );
    });
    await checkPrompt("Change file");
    const share = p.locator("#picker button.mini").filter({ hasText: "Share a file" });
    if (width < 500) await share.tap();
    else await share.click();
    assert.match(await p.textContent("#fileStatus"), /sample\.png/);
    await p.locator("#footer a[href='#home']").evaluate((el) => el.click());
}

async function checkMergePreview(p) {
    const { PDFDocument } = require("pdf-lib");
    const pdf = await PDFDocument.create();
    for (let i = 0; i < 3; i++) pdf.addPage([300 + i * 20, 400]).drawText("Page " + (i + 1));
    const file = { name: "one.pdf", mimeType: "application/pdf", buffer: Buffer.from(await pdf.save()) };
    await openTool(p, "pdf-merge");
    await p.setInputFiles("#mergePdfFiles", [file, { ...file, name: "two.pdf" }]);
    await p.click("#loadMergePdfs");
    const pages = p.locator("#mergePdfDocuments canvas");
    await pages.first().scrollIntoViewIfNeeded();
    await p.waitForSelector("#mergePdfDocuments canvas[data-rendered=true]");
    assert.equal(await pages.count(), 1);
    assert.equal(await p.locator("#toggleMergePages").getAttribute("aria-expanded"), "false");
    await p.click('[data-pdf-action="preview-next"]');
    assert.match(await pages.first().getAttribute("aria-label"), /page 2 in one.pdf/);
    await p.click('#mergePdfDocuments [data-pdf-action="rotate-right"]');
    await p.click("#toggleMergePages");
    assert.equal(await pages.count(), 6);
    await p.locator("#mergePdfDocuments [data-pdf-page-select]").last().uncheck();
    await p.click("#toggleMergePages");
    assert.equal(await pages.count(), 1);
    const [dl] = await Promise.all([p.waitForEvent("download"), p.click("#mergePdfsBtn")]);
    const merged = await PDFDocument.load(readFileSync(await dl.path()));
    assert.equal(merged.getPageCount(), 5);
    assert.equal(merged.getPage(1).getRotation().angle, 90);
    assert.equal(
        await p.evaluate(() => document.documentElement.scrollWidth),
        await p.evaluate(() => innerWidth),
    );
    await p.click("#resetMergePdfs");
    assert.equal(await pages.count(), 0);
    assert.equal(await p.locator("#toggleMergePages").isVisible(), false);
    await openTool(p, "pdf-split");
    await p.setInputFiles("#splitPdfFile", file);
    await p.click("#loadSplitPdf");
    await p.waitForSelector("#splitPdfPages canvas");
    assert.equal(await p.locator("#splitPdfPages canvas").count(), 3);
}
async function checkThemes(p, width) {
    const active = () => p.getAttribute("html", "data-theme");
    const background = () => p.locator("#experience").evaluate((el) => getComputedStyle(el).backgroundImage);
    async function choose(mode) {
        await p.click("#themeMenuButton");
        await p.click('[data-theme-choice="' + mode + '"]');
    }
    assert.equal(await active(), "dark");
    const dark = await background();
    if (await p.locator("#themeToggle").isVisible()) await p.click("#themeToggle");
    else await choose("light");
    assert.equal(await active(), "light");
    assert.notEqual(await background(), dark);
    await p.reload();
    assert.equal(await active(), "light");
    await p.emulateMedia({ colorScheme: "dark" });
    await choose("system");
    assert.equal(await active(), "dark");
    await p.emulateMedia({ colorScheme: "light" });
    await p.waitForFunction(() => document.documentElement.dataset.theme === "light");
    await choose(width === 390 ? "light" : "dark");
}
