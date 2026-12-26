const fs = require("node:fs");
const assert = require("node:assert/strict");
const { toolCatalog: catalog } = require("../public/toolCatalog");
module.exports = async function checkRoadmap(p) {
    async function run(name, values = [], before) {
        const { id, route } = catalog.find((t) => t.name === name);
        await p.evaluate((hash) => (location.hash = hash), route);
        await p.locator(route).waitFor();
        const el = p.locator('.toolCard[data-tool-id="' + id + '"]');
        for (const [i, v] of values.entries()) {
            if (v === undefined) continue;
            const b = p.locator(i ? "#" + id + "Param" + i : route);
            if (typeof v === "object") await b.setInputFiles(v);
            else if (await b.evaluate((b) => b.tagName === "SELECT")) await b.selectOption(v);
            else await b.fill(String(v));
        }
        if (before) await before(el);
        await el.locator(".buttonRow button").first().click();
        await p.waitForFunction(
            (id) => !document.querySelector('.toolCard[data-tool-id="' + id + '"] [aria-busy]'),
            id,
        );
        const msg = await el.locator(".statusMessage").textContent(),
            out = await el.locator("#" + id + "Result").inputValue();
        assert.equal(await el.locator(".statusMessage.error").count(), 0, name + " " + msg);
        return { el, out, msg };
    }
    const sample = await p.evaluate(() => {
        const c = document.createElement("canvas");
        c.width = 300;
        c.height = 200;
        const g = c.getContext("2d");
        g.fillStyle = "red";
        g.fillRect(0, 0, 300, 200);
        return c.toDataURL().split(",")[1];
    });
    const image = { name: "red.png", mimeType: "image/png", buffer: Buffer.from(sample, "base64") };
    let pdf = await require("pdf-lib").PDFDocument.create(),
        page = pdf.addPage();
    page.drawText("First page", { x: 40, y: 650 });
    const form = pdf.getForm();
    form.createTextField("first").addToPage(page, { x: 40, y: 500 });
    pdf.addPage().drawText("Second page");
    const f = { name: "a.pdf", mimeType: "application/pdf", buffer: Buffer.from(await pdf.save()) };

    async function download(name, args) {
        const { el, msg } = await run(name, args);
        assert.equal(msg, "");
        let [dl] = await Promise.all([
            p.waitForEvent("download"),
            el.locator(".benchPreview .actionButton").last().click(),
        ]);
        return { name: "sample.pdf", mimeType: "application/pdf", buffer: fs.readFileSync(await dl.path()) };
    }
    let locked = await download("PDF Protect", [f, "pass1"]);
    let changed = await download("PDF Change Password", [locked, "pass1", "pass2"]);
    let unlocked = await download("Unlock PDF", [changed, "pass2"]);
    assert.equal((await require("pdf-lib").PDFDocument.load(unlocked.buffer)).getPageCount(), 2);
    let masked = await download("Redact PDF (secure)", [f, 1, 0, 0, 30, 30, "First"]);
    const text = await run("PDF To Text", [masked]);
    assert.match(text.out, /No selectable text/);
    let edited = await download("PDF Editor", [f, "", "Test label"]);
    assert.match((await run("PDF To Text", [edited])).out, /Test label/);

    const crop = await run("Image Cropper", [image], async (e) => {
        await e.locator(".cropper-crop-box").waitFor();
        await e.locator("select").first().selectOption("Circle");
    });
    assert.match(crop.out, /200 × 200/);
    const qr = await download("Wi-Fi QR Code", ["testnet", "example", "WPA"]);
    assert.match(
        (await run("QR Scanner", [{ ...qr, name: "sample.png", mimeType: "image/png" }])).out,
        /S:testnet/,
    );
    const tone = await download("Tone Generator", [0.5, 440]);
    const wave = { ...tone, name: "tone.wav", mimeType: "audio/wav" };
    assert.equal(tone.buffer.subarray(0, 4).toString(), "RIFF");
    assert.ok(Math.abs(JSON.parse((await run("Audio Tempo", [wave, 2])).out).seconds - 0.25) < 0.01);
    const textImage = await p.evaluate(() => {
        const c = document.createElement("canvas");
        c.width = 440;
        c.height = 100;
        const g = c.getContext("2d");
        g.fillStyle = "white";
        g.fillRect(0, 0, 440, 100);
        g.fillStyle = "black";
        g.font = "bold 60px Arial";
        g.fillText("Hello World", 12, 72);
        return c.toDataURL().split(",")[1];
    });
    assert.match(
        (await run("OCR", [{ ...image, buffer: Buffer.from(textImage, "base64") }])).out,
        /Hello World/,
    );
};
