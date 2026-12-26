const { StandardFonts, PDFDocument, PDFTextField, PDFCheckBox, PDFDropdown } = require("pdf-lib");
const { surface, blob, decode } = require("./imageWorkbench");
const { pack } = require("./archiveTools");
const { selectionEditor } = require("./selectionEditor");
function signaturePad({ block, button, hint, inputs }) {
    const area = block("benchPreview"),
        g = surface(640, 180),
        pad = g.canvas;
    pad.style.cssText =
        "background:white;width:min(100%,640px);height:auto;max-height:none;touch-action:none;cursor:crosshair;border-radius:6px";
    pad.setAttribute("aria-label", "Draw a signature here or type your name in the field above");
    hint("Draw a signature or enter your name above. The drawing takes precedence.");
    area.append(pad);
    let pointer;
    function trace(e) {
        const r = pad.getBoundingClientRect();
        g.lineTo(((e.clientX - r.left) * pad.width) / r.width, ((e.clientY - r.top) * pad.height) / r.height);
        g.stroke();
        inputs[0].drawing = pad;
    }
    pad.onpointerdown = (e) => {
        pointer = e.pointerId;
        pad.setPointerCapture(pointer);
        g.lineWidth = 3;
        g.lineCap = "round";
        g.lineJoin = "round";
        g.beginPath();
        trace(e);
    };
    pad.onpointermove = (e) => {
        if (pointer === e.pointerId) trace(e);
    };
    pad.onlostpointercapture = () => (pointer = undefined);
    button(
        "Clear drawing",
        () => {
            g.clearRect(0, 0, pad.width, pad.height);
            inputs[0].drawing = null;
        },
        area,
    );
}
function formFields({ inputs, block, message, active }) {
    const options = block("benchGrid");
    inputs[0].addEventListener("change", async () => {
        const source = inputs[0].files[0];
        const fields = new Map();
        inputs[0].formEdits = fields;
        options.replaceChildren();
        if (!source || source.size > 50 * 1024 ** 2) return;
        try {
            const pdf = await PDFDocument.load(await source.arrayBuffer());
            if (!active() || inputs[0].files[0] !== source) return;
            for (const f of pdf.getForm().getFields()) {
                const label = document.createElement("label"),
                    box = document.createElement(f instanceof PDFDropdown ? "select" : "input");
                label.className = "extraField";
                label.textContent = f.getName();
                if (f instanceof PDFTextField) box.value = f.getText() || "";
                else if (f instanceof PDFCheckBox) {
                    box.type = "checkbox";
                    box.checked = f.isChecked();
                } else if (f instanceof PDFDropdown) {
                    for (const opt of f.getOptions()) box.add(new Option(opt, opt));
                    box.value = f.getSelected()[0] || "";
                } else continue;
                box.disabled = f.isReadOnly();
                box.oninput = () =>
                    fields.set(f.getName(), box.type === "checkbox" ? box.checked : box.value);
                label.append(box);
                options.append(label);
            }
        } catch (e) {
            if (active()) message(e.message, true);
        }
    });
}
module.exports = function register(t, { file, pages, read, save, selected, open, raster, asImage }) {
    for (const sign of [false, true]) {
        const fields = [
            file,
            pages,
            sign ? "Typed signature" : "Text (optional)",
            "#Left pt=40",
            "#Bottom pt=70",
            sign ? "#Size=24" : "#Font size=16",
        ];
        if (!sign) fields.push("*Overlay image (optional)=image/*", "#Image width pt=140", "?Flatten form");
        t(
            sign ? "PDF Sign" : "PDF Editor",
            sign
                ? "Draw a signature or typeset a name on selected pages. This adds a visual mark only."
                : "Fill PDF fields, add text or images and optionally flatten the completed form.",
            fields,
            async ([f, s, text, x, y, size, image, width, flatten], ctx) => {
                const doc = await read(f),
                    input = ctx.inputs[0],
                    ink = sign && input.drawing;
                if (sign && !text && !ink) throw Error("Type a name or draw a signature.");
                const overlay = ink ? ink.getContext("2d") : image ? await decode(image) : null;
                const mark = overlay ? await doc.embedPng(await (await blob(overlay)).arrayBuffer()) : null;
                if (!sign) {
                    const form = doc.getForm();
                    for (const [name, v] of input.formEdits || []) {
                        const field = form.getField(name);
                        if (field instanceof PDFTextField) field.setText(v);
                        else if (field instanceof PDFCheckBox) v ? field.check() : field.uncheck();
                        else if (field instanceof PDFDropdown) field.select(v);
                    }
                    if (flatten) form.flatten();
                }
                const font = await doc.embedFont(
                    sign ? StandardFonts.TimesRomanItalic : StandardFonts.Helvetica,
                );
                for (const index of selected(doc, s)) {
                    const page = doc.getPage(index);
                    if (mark) {
                        const w = sign ? size * 6 : width;
                        page.drawImage(mark, { x, y, width: w, height: (w * mark.height) / mark.width });
                    }
                    if (text && !ink) page.drawText(text, { x, y, font, size });
                }
                return save(doc, ctx);
            },
            {
                enhance: sign ? signaturePad : formFields,
                optionalFiles: [6],
                action: sign ? "Apply signature" : "Save changes",
            },
        );
    }
    const loadPage = async (f, inputs) => {
        let close;
        const doc = await open(f, { dispose: (fn) => (close = fn) });
        try {
            return (await raster(doc, inputs[1].valueAsNumber)).canvas;
        } finally {
            await close();
        }
    };
    t(
        "Redact PDF (secure)",
        "Draw an opaque mask over a region and rebuild the entire PDF as flattened images. Review the result before sharing.",
        [
            file,
            "#Page=1",
            "#Left pt=30",
            "#Top pt=30",
            "#Width pt=200",
            "#Height pt=45",
            "Search text to mask on all pages (optional)",
        ],
        async ([f, s, x, y, w, h, query], ctx) => {
            const doc = await open(f, ctx),
                out = await PDFDocument.create();
            if (
                !Number.isInteger(s) ||
                s < 1 ||
                s > doc.numPages ||
                Math.min(x, y) < 0 ||
                Math.min(w, h) <= 0
            )
                throw Error("Check the mask and page number.");
            let hits = 0;
            for (let i = 1; i <= doc.numPages; i++) {
                const g = await raster(doc, i, 2);
                g.fillStyle = "black";
                if (i === s) {
                    if (2 * x >= g.canvas.width || 2 * y >= g.canvas.height)
                        throw Error("Mask lies outside this page.");
                    g.fillRect(
                        Math.floor(x * 2),
                        Math.floor(y * 2),
                        Math.ceil(w * 2) + 1,
                        Math.ceil(h * 2) + 1,
                    );
                }
                if (query) {
                    const page = await doc.getPage(i),
                        viewport = page.getViewport({ scale: 2 });
                    for (const item of (await page.getTextContent()).items) {
                        if (!item.str?.toLowerCase().includes(query.toLowerCase())) continue;
                        if (item.transform[1] || item.transform[2])
                            throw Error("Rotated text requires a manually drawn mask.");
                        const [px, py] = item.transform.slice(4);
                        const [a, b, c, d] = viewport.convertToViewportRectangle([
                            px - 2,
                            py - item.height * 0.45,
                            px + item.width + 2,
                            py + item.height * 1.35,
                        ]);
                        g.fillRect(Math.min(a, c), Math.min(b, d), Math.abs(c - a), Math.abs(d - b));
                        hits++;
                    }
                }
                if (i === s) ctx.show(g.canvas);
                await asImage(out, g, false, 1, 2);
                if (!ctx.active()) return;
            }
            if (query && !hits)
                throw Error("No matching text runs. Check spelling, or draw the mask manually.");
            return (
                (await save(out, ctx)) +
                (query
                    ? "\nMasked " +
                      hits +
                      " matching text runs. Split words or scanned pages may be missed. Review every page."
                    : "")
            );
        },
        { enhance: selectionEditor(loadPage, 2), action: "Flatten and redact" },
    );
    t(
        "Compress PDF",
        "Optimize images while preserving text, or rasterize pages at a chosen quality. Download several results as a ZIP.",
        [
            "+PDFs=.pdf,application/pdf",
            ["Method", "Optimize images", "Rewrite objects", "Raster JPEG"],
            "#JPEG quality (0.1–1)=0.75",
        ],
        async ([files, method, q], ctx) => {
            if (q < 0.1 || q > 1) throw Error("Choose JPEG quality from 0.1 to 1.");
            const results = [],
                summary = [];
            for (const f of files) {
                let bytes;
                if (method === "Raster JPEG") {
                    const doc = await open(f, ctx),
                        out = await PDFDocument.create();
                    for (let j = 1; j <= doc.numPages; j++) {
                        await asImage(out, await raster(doc, j), true, q);
                        if (!ctx.active()) return;
                    }
                    bytes = await out.save();
                } else if (method === "Rewrite objects") bytes = await (await read(f)).save();
                else {
                    const init = require("@neslinesli93/qpdf-wasm");
                    const mod = await (init.default || init)({
                        noInitialRun: true,
                        locateFile: () => "/qpdf.wasm",
                        printErr: () => {},
                    });
                    mod.FS.writeFile("input.pdf", new Uint8Array(await f.arrayBuffer()));
                    const status = mod.callMain([
                        "input.pdf",
                        "--object-streams=generate",
                        "--recompress-flate",
                        "--compression-level=9",
                        "--optimize-images",
                        "--jpeg-quality=" + Math.round(q * 100),
                        "output.pdf",
                    ]);
                    if (status && status !== 3)
                        throw Error("Cannot optimize this PDF. Try rewriting its objects.");
                    bytes = mod.FS.readFile("output.pdf");
                }
                const smaller = bytes.length < f.size;
                results.push(
                    new File([smaller ? bytes : f], results.length + 1 + "-" + f.name, {
                        type: "application/pdf",
                    }),
                );
                summary.push(
                    f.name +
                        " · " +
                        f.size +
                        " → " +
                        results.at(-1).size +
                        " bytes" +
                        (smaller ? "" : " (original retained)"),
                );
            }
            if (results.length === 1) ctx.save(results[0], results[0].name);
            else ctx.save(await pack(results), "compressed.zip");
            return summary.join("\n");
        },
    );
};
