const {
    PDFDocument,
    PDFName,
    PDFDict,
    PDFRawStream,
    StandardFonts,
    rgb,
    degrees,
    PageSizes,
} = require("pdf-lib");
const { parsePageRanges, loadPdfDocument } = require("./pdfTools");
const { surface, decode, blob } = require("./imageWorkbench");
const { pack, inspect, extract } = require("./archiveTools");
const file = "*PDF=.pdf,application/pdf",
    other = "*Second PDF=.pdf,application/pdf",
    pageNo = "#Page=1",
    pages = "Pages (blank for all, e.g. 1-3,5)";
const read = async (f) => loadPdfDocument(await f.arrayBuffer());
async function save(doc, ctx) {
    const bytes = await doc.save();
    ctx.save(new Blob([bytes], { type: "application/pdf" }), "result.pdf");
    return doc.getPageCount() + " pages · " + bytes.length + " bytes";
}
async function open(f, ctx) {
    const doc = await require("pdfjs-dist/build/pdf.mjs").getDocument({
        data: new Uint8Array(await f.arrayBuffer()),
        isEvalSupported: false,
        useSystemFonts: true,
    }).promise;
    ctx.dispose(() => doc.destroy());
    return doc;
}
async function raster(doc, i, scale = 1) {
    const page = await doc.getPage(i),
        viewport = page.getViewport({ scale }),
        g = surface(Math.ceil(viewport.width), Math.ceil(viewport.height));
    await page.render({ canvasContext: g, viewport }).promise;
    return g;
}
async function asImage(doc, g, lossy = false, quality = 0.8, scale = 1) {
    const bytes = await (await blob(g, lossy ? "jpeg" : "png", quality)).arrayBuffer();
    const img = lossy ? await doc.embedJpg(bytes) : await doc.embedPng(bytes);
    const p = doc.addPage([img.width / scale, img.height / scale]);
    p.drawImage(img, { x: 0, y: 0, ...p.getSize() });
}
function selected(doc, s) {
    return parsePageRanges(s, doc.getPageCount()).map((i) => i - 1);
}
function button(ctx, title, fn) {
    const b = document.createElement("button");
    b.textContent = title;
    b.className = "secondaryButton";
    b.onclick = fn;
    ctx.show(b);
    return b;
}
async function printSource(n, v, ctx) {
    const page = document.createElement("article");
    page.className = "paper";
    if (n === "Text To PDF") page.textContent = v;
    else if (n === "Word to PDF" || n === "PowerPoint to PDF") {
        const zip = await inspect(v);
        try {
            const list = zip.entries
                .filter((e) =>
                    n === "Word to PDF"
                        ? e.filename === "word/document.xml"
                        : /^ppt\/slides\/slide\d+\.xml$/.test(e.filename),
                )
                .sort((a, b) => a.filename.localeCompare(b.filename, undefined, { numeric: true }));
            if (!list.length) throw Error("No document text found.");
            for (let entry of list) {
                let xml = new DOMParser().parseFromString(
                        await (await extract(entry)).text(),
                        "application/xml",
                    ),
                    div = document.createElement("div");
                div.style.breakAfter = "page";
                div.textContent = Array.from(xml.getElementsByTagNameNS("*", "p"), (p) =>
                    Array.from(p.getElementsByTagNameNS("*", "t"), (x) => x.textContent).join(""),
                ).join("\n");
                page.append(div);
            }
        } finally {
            await zip.close();
        }
    } else
        page.append(
            require("dompurify").sanitize(n === "Markdown to PDF" ? require("marked").marked.parse(v) : v, {
                RETURN_DOM_FRAGMENT: true,
                ALLOWED_TAGS:
                    "p h1 h2 h3 h4 h5 h6 ol ul li em strong code pre table thead tbody tr td th br hr blockquote b i".split(
                        " ",
                    ),
                ALLOWED_ATTR: [],
            }),
        );
    ctx.show(page);
    button(ctx, "Print or save PDF", () => {
        let copy = page.cloneNode(true);
        copy.classList.add("printing");
        document.body.append(copy);
        try {
            window.print();
        } finally {
            copy.remove();
        }
    });
    return page.innerText;
}
async function protect([f, p, s], ctx, n) {
    if (!p || (n === "PDF Change Password" && !s)) throw Error("Supply the required password.");
    const init = require("@neslinesli93/qpdf-wasm"),
        mod = await (init.default || init)({
            noInitialRun: true,
            locateFile: (path) => new URL("/" + path, location.origin).href,
            printErr: () => {},
        });
    mod.FS.writeFile("input.pdf", new Uint8Array(await f.arrayBuffer()));
    const args =
        n === "Unlock PDF"
            ? ["--password=" + p, "--decrypt"]
            : [
                  ...(n === "PDF Change Password" ? ["--password=" + p] : []),
                  "--encrypt",
                  n === "PDF Restrict" ? "" : n === "PDF Change Password" ? s : p,
                  n === "PDF Restrict" ? p : crypto.randomUUID(),
                  "256",
                  ...(n === "PDF Restrict" ? ["--print=none", "--extract=n", "--modify=none"] : []),
                  "--",
              ];
    const status = mod.callMain([...args, "input.pdf", "out.pdf"]);
    if (status && status !== 3) throw Error("Check your PDF and password.");
    let data = mod.FS.readFile("out.pdf");
    ctx.save(new Blob([data], { type: "application/pdf" }), "result.pdf");
    return data.length + " bytes";
}
module.exports = (group) => {
    const t = group("PDF");
    for (const [name, desc, field] of [
        ["Text To PDF", "Paginate plain text using the browser print dialog.", "@Text"],
        ["Markdown to PDF", "Preview Markdown headings and lists before printing to PDF.", "@Markdown"],
        ["Word to PDF", "Extract DOCX paragraphs for a printable text PDF.", "*Word=.docx"],
        ["PowerPoint to PDF", "Print the text of each PPTX slide on a separate page.", "*Presentation=.pptx"],
        ["HTML to PDF", "Preview safe HTML blocks and print them to a PDF.", "@HTML"],
    ])
        t(name, desc, [field], ([v], ctx) => printSource(name, v, ctx));
    for (const [n, d] of [
        ["Unlock PDF", "Save a readable copy of a protected PDF using its current password."],
        ["PDF Protect", "Set an opening password with AES-256 encryption."],
        ["PDF Change Password", "Use the current password to set a new opening password."],
        [
            "PDF Restrict",
            "Set owner permissions to discourage printing, copying and editing in compatible readers.",
        ],
    ])
        t(
            n,
            d,
            [
                file,
                n === "PDF Restrict"
                    ? "!Owner password"
                    : n === "PDF Protect"
                      ? "!New password"
                      : "!Current password",
                ...(n === "PDF Change Password" ? ["!New password"] : []),
            ],
            (a, ctx) => protect(a, ctx, n),
        );
    t(
        "Images to PDF",
        "Create one PDF page per image in selection order.",
        ["+Images=image/png,image/jpeg,image/webp"],
        async ([files], ctx) => {
            const doc = await PDFDocument.create();
            for (let f of files) await asImage(doc, await decode(f));
            return save(doc, ctx);
        },
    );
    for (const [n, desc, format] of [
        ["PDF to Images", "Turn selected PDF pages into image files or an archive."],
        ["PDF Images", "Export a range of document pages as pictures."],
        ["PDF To WebP", "Render individual pages as compact WebP images.", "webp"],
        ["PDF To JPG", "Download selected pages as JPEG photographs.", "jpeg"],
        ["PDF To PNG", "Save sharp, lossless page images in PNG format.", "png"],
    ])
        (n === "PDF to Images" || n === "PDF Images" ? group("Images") : t)(
            n,
            desc,
            [file, pages, "#Scale=1.5", ...(format ? [] : [["Format", "png", "jpeg", "webp"]])],
            async ([f, s, z, m], ctx) => {
                let doc = await open(f, ctx),
                    list = parsePageRanges(s, doc.numPages),
                    files = [],
                    size = 0;
                for (let i of list) {
                    const g = await raster(doc, i, z),
                        b = await blob(g, format || m);
                    size += b.size;
                    if (size > 50 * 1024 ** 2 && list.length > 1)
                        throw Error("Try fewer pages or a smaller scale.");
                    files.push(new File([b], "page-" + i + "." + b.type.slice(6)));
                    if (!ctx.active()) return;
                }
                if (files.length === 1) ctx.save(files[0], files[0].name);
                else ctx.save(await pack(files), "pages.zip");
                return files.length + " images";
            },
        );
    for (const [n, d] of [
        ["Delete PDF Pages", "Remove selected ranges and retain the other pages in order."],
        ["Reverse PDF Pages", "Save the last page first and reverse the remaining sequence."],
        ["PDF Studio", "Combine range selection, page ordering and rotation in a new PDF."],
        ["PDF Extract", "Copy selected pages into a separate document."],
        ["PDF Reorder", "Set a new page order with a comma-separated list."],
        ["PDF Duplicate", "Place a duplicate immediately after each selected page."],
        ["PDF Organizer", "Preview page thumbnails and export a chosen sequence."],
        ["PDF Extract Odd Even", "Keep only odd or even page numbers for duplex workflows."],
        ["PDF Interleave", "Alternate pages from two scans with optional reversal of the back stack."],
    ]) {
        t(
            n,
            d,
            [
                file,
                ...(n === "Reverse PDF Pages"
                    ? []
                    : n === "PDF Interleave"
                      ? [other, "?Reverse second PDF"]
                      : n === "PDF Extract Odd Even"
                        ? [["Keep", "Odd", "Even"]]
                        : [
                              n === "Delete PDF Pages" ? "Pages to remove" : pages,
                              ...(n === "PDF Studio" ? [["Rotation", "0", "90", "180", "270"]] : []),
                          ]),
            ],
            async ([f, s, m], ctx) => {
                let doc = await read(f),
                    out = await PDFDocument.create(),
                    all = selected(doc, ""),
                    ids = all;
                if (n === "PDF Interleave") {
                    let second = await read(s),
                        a = await out.copyPages(doc, all),
                        b = await out.copyPages(second, selected(second, ""));
                    if (m) b.reverse();
                    for (let i = 0; i < Math.max(a.length, b.length); i++) {
                        if (a[i]) out.addPage(a[i]);
                        if (b[i]) out.addPage(b[i]);
                    }
                } else {
                    if (n === "PDF Extract Odd Even")
                        ids = all.filter((i) => i % 2 === (s === "Odd" ? 0 : 1));
                    else if (n === "Reverse PDF Pages") ids = all.reverse();
                    else {
                        const list = selected(doc, s);
                        ids =
                            n === "Delete PDF Pages"
                                ? all.filter((i) => !list.includes(i))
                                : n === "PDF Duplicate"
                                  ? all.flatMap((i) => (list.includes(i) ? [i, i] : [i]))
                                  : list;
                    }
                    if (!ids.length) throw Error("Keep at least one page.");
                    if (n === "PDF Organizer") {
                        let pdf = await open(f, ctx);
                        for (let i of ids.slice(0, 24)) {
                            let g = await raster(pdf, i + 1, 0.22);
                            g.canvas.title = "Page " + (i + 1);
                            ctx.show(g.canvas);
                        }
                    }
                    for (let p of await out.copyPages(doc, ids)) {
                        if (m) p.setRotation(degrees(p.getRotation().angle + Number(m)));
                        out.addPage(p);
                    }
                }
                return save(out, ctx);
            },
        );
    }
    for (const [n, d] of [
        ["PDF Viewer", "Read pages at a chosen zoom and locate words in the text layer."],
        ["PDF Presentation", "Step through rendered slides with arrow keys and optional fullscreen."],
    ])
        t(
            n,
            d,
            [file, pageNo, "#Zoom=1.2", ...(n === "PDF Viewer" ? ["Search"] : [])],
            async ([f, i, z, q], ctx) => {
                const doc = await open(f, ctx),
                    container = document.createElement("div");
                container.tabIndex = 0;
                container.style.background = "#151920";
                ctx.show(container);
                async function show(j) {
                    if (j < 1 || j > doc.numPages) return;
                    const g = await raster(doc, j, z);
                    i = j;
                    g.canvas.style.maxHeight = "95vh";
                    container.replaceChildren(g.canvas, document.createTextNode(i + " / " + doc.numPages));
                }
                await show(i);
                button(ctx, "Previous", () => show(i - 1));
                button(ctx, "Next", () => show(i + 1));
                button(ctx, "Fullscreen", () => {
                    container.focus();
                    container.requestFullscreen?.();
                });
                container.onkeydown = (e) => {
                    if (e.key === "ArrowRight") show(i + 1);
                    if (e.key === "ArrowLeft") show(i - 1);
                };
                container.focus();
                let found = [];
                if (q)
                    for (let j = 1; j <= doc.numPages; j++)
                        if ((await pageText(doc, j)).toLowerCase().includes(q.toLowerCase())) found.push(j);
                return q ? "Matching pages " + (found.join(", ") || "none") : doc.numPages + " pages";
            },
        );
    async function pageText(doc, i) {
        return (await (await doc.getPage(i)).getTextContent()).items
            .map((v) => (v.str || "") + (v.hasEOL ? "\n" : " "))
            .join("")
            .trim();
    }
    for (const [n, d] of [
        ["PDF To Text", "Read selectable text page by page without OCR."],
        ["PDF Word Counter", "Count words, characters and reading time for each page."],
        ["PDF To HTML", "Save escaped text as one HTML section per page."],
    ])
        t(
            n,
            d,
            [file],
            async ([f], ctx) => {
                let doc = await open(f, ctx),
                    list = [];
                for (let i = 1; i <= doc.numPages; i++) list.push(await pageText(doc, i));
                if (n === "PDF Word Counter") {
                    let perPage = list.map((s) => s.match(/\S+/g)?.length || 0),
                        words = perPage.reduce((a, b) => a + b, 0);
                    return { words, characters: list.join("").length, perPage, minutes: words / 200 };
                }
                if (n === "PDF To HTML")
                    return (
                        '<!doctype html><meta charset="utf-8">' +
                        list
                            .map(
                                (s, i) =>
                                    "<section><h2>Page " +
                                    (i + 1) +
                                    "</h2><p>" +
                                    s
                                        .replaceAll("&", "&amp;")
                                        .replaceAll("<", "&lt;")
                                        .replaceAll(">", "&gt;")
                                        .replaceAll("\n", "<br>") +
                                    "</p></section>",
                            )
                            .join("\n")
                    );
                return list.join("\n\n").trim() || "No selectable text found.";
            },
            { extension: n === "PDF To HTML" ? "html" : "txt" },
        );
    t("PDF Attachments", "List embedded attachments and save individual files.", [file], async ([f], ctx) => {
        const data = await (await open(f, ctx)).getAttachments();
        for (let a of Object.values(data || {}))
            ctx.save(new Blob([a.content]), a.filename.split(/[\\/]/).pop());
        return data ? Object.keys(data) : "No attachments.";
    });
    t(
        "PDF Screenshot",
        "Capture a page or a rectangular area as a PNG at the chosen zoom.",
        [
            file,
            pageNo,
            "#Zoom=1.5",
            "#Left px=0",
            "#Top px=0",
            "#Width (0 for rest)=0",
            "#Height (0 for rest)=0",
        ],
        async ([f, i, z, x, y, w, h], ctx) => {
            let g = await raster(await open(f, ctx), i, z),
                out = surface(w || g.canvas.width - x, h || g.canvas.height - y);
            out.drawImage(g.canvas, -x, -y);
            return require("./imageWorkbench").send(out, ctx);
        },
    );
    t(
        "PDF Compare",
        "Compare the same page in two documents using a difference image and changed-pixel percentage.",
        [file, other, pageNo],
        async ([f, b, i], ctx) => {
            const a = await raster(await open(f, ctx), i),
                g = await raster(await open(b, ctx), i),
                w = Math.max(a.canvas.width, g.canvas.width),
                h = Math.max(a.canvas.height, g.canvas.height),
                out = surface(w, h);
            ctx.show(a.canvas);
            ctx.show(g.canvas);
            out.drawImage(a.canvas, 0, 0);
            out.globalCompositeOperation = "difference";
            out.drawImage(g.canvas, 0, 0);
            ctx.show(out.canvas);
            let data = out.getImageData(0, 0, w, h).data,
                count = 0;
            for (let j = 0; j < data.length; j += 4) if (data[j] + data[j + 1] + data[j + 2] > 15) count++;
            return ((100 * count) / (w * h)).toFixed(2) + "% changed";
        },
    );

    require("./pdfEditing")(t, { file, pages, read, save, selected, open, raster, asImage });
    t(
        "PDF Delete Blank",
        "Discard visually empty pages using a white pixel threshold.",
        [file, "#White threshold=250"],
        async ([f, s], ctx) => {
            const doc = await open(f, ctx),
                out = await PDFDocument.create(),
                keep = [];
            for (let i = 1; i <= doc.numPages; i++) {
                let g = await raster(doc, i);
                if (
                    g
                        .getImageData(0, 0, g.canvas.width, g.canvas.height)
                        .data.some((v, j) => j % 4 !== 3 && v < s)
                )
                    keep.push(i - 1);
            }
            if (!keep.length) throw Error("All pages were blank.");
            for (let p of await out.copyPages(await read(f), keep)) out.addPage(p);
            return save(out, ctx);
        },
    );
    const key = (s) => PDFName.of(s),
        get = (dict, name) => dict.get(key(name))?.toString();
    for (const [n, d] of [
        ["PDF Inspector", "Inspect document properties or set a new title and author."],
        ["PDF Remove Metadata", "Remove the information dictionary and document XMP metadata."],
        ["PDF Size Analyzer", "Measure stored stream sizes for images, fonts and other objects."],
        ["PDF Structure", "Review page geometry, resources and annotation counts."],
        ["PDF Page Counter", "Count pages and summarize page sizes."],
        ["PDF Page Dimensions", "Inspect page boxes, dimensions in points and rotation angles."],
        ["PDF Version", "Inspect the PDF header version, tagging and linearization markers."],
        ["PDF Fonts", "List font names, subtypes and embedded font references."],
        ["PDF Color Space", "Check image color spaces and page annotation counts."],
    ])
        t(
            n,
            d,
            [file, ...(n === "PDF Inspector" ? ["New title", "New author"] : [])],
            async ([f, title, author], ctx) => {
                let header = await f.slice(0, 1024).text();
                if (n === "PDF Version")
                    return {
                        version: header.match(/%PDF-([\d.]+)/)?.[1],
                        linearized: header.includes("/Linearized"),
                        tagged: (
                            await PDFDocument.load(await f.arrayBuffer(), {
                                ignoreEncryption: true,
                                updateMetadata: false,
                            })
                        ).catalog.has(key("StructTreeRoot")),
                    };
                let doc = await read(f);
                if (n === "PDF Remove Metadata") {
                    let info = doc.context.trailerInfo.Info;
                    if (info) doc.context.delete(info);
                    doc.context.trailerInfo.Info = undefined;
                    let ref = doc.catalog.get(key("Metadata"));
                    if (ref) doc.context.delete(ref);
                    doc.catalog.delete(key("Metadata"));
                    return save(doc, ctx);
                }
                if (n === "PDF Inspector") {
                    if (title) doc.setTitle(title);
                    if (author) doc.setAuthor(author);
                    if (title || author) await save(doc, ctx);
                    return {
                        title: doc.getTitle(),
                        author: doc.getAuthor(),
                        subject: doc.getSubject(),
                        creator: doc.getCreator(),
                        producer: doc.getProducer(),
                        created: doc.getCreationDate(),
                        modified: doc.getModificationDate(),
                    };
                }
                const pages = doc
                        .getPages()
                        .map((p) => ({
                            ...p.getSize(),
                            rotation: p.getRotation().angle,
                            mediaBox: p.getMediaBox(),
                            cropBox: p.getCropBox(),
                            annotations: p.node.Annots()?.size() || 0,
                        })),
                    fonts = [],
                    images = [],
                    sizes = { total: f.size, images: 0, fonts: 0, otherStreams: 0 };
                for (const [, o] of doc.context.enumerateIndirectObjects()) {
                    if (o instanceof PDFDict && get(o, "Type") === "/Font") {
                        const desc = o.lookup(key("FontDescriptor"));
                        fonts.push({
                            name: get(o, "BaseFont"),
                            subtype: get(o, "Subtype"),
                            embedded: desc
                                ? ["FontFile", "FontFile2", "FontFile3"].some((k) => desc.has(key(k)))
                                : undefined,
                        });
                    }
                    if (o instanceof PDFRawStream) {
                        if (get(o.dict, "Subtype") === "/Image") {
                            images.push({ space: get(o.dict, "ColorSpace"), bytes: o.contents.length });
                            sizes.images += o.contents.length;
                        } else if (o.dict.has(key("Length1"))) sizes.fonts += o.contents.length;
                        else sizes.otherStreams += o.contents.length;
                    }
                }
                return n === "PDF Size Analyzer"
                    ? sizes
                    : n === "PDF Page Counter"
                      ? {
                            count: pages.length,
                            sizes: [...new Set(pages.map((p) => p.width + " × " + p.height))],
                        }
                      : n === "PDF Page Dimensions"
                        ? pages
                        : n === "PDF Fonts"
                          ? fonts
                          : n === "PDF Color Space"
                            ? { images, annotations: pages.map((p) => p.annotations) }
                            : { pages, fonts, images, sizes };
            },
        );
    t("PDF Flatten", "Bake filled form fields into the page content.", [file], async ([f], ctx) => {
        let doc = await read(f);
        doc.getForm().flatten();
        return save(doc, ctx);
    });
    for (const [n, d, a] of [
        [
            "PDF Annotate",
            "Highlight, underline or add a comment at a chosen position.",
            [
                "Comment=Review",
                "#Left=40",
                "#Bottom=80",
                "#Width=140",
                ["Style", "Highlight", "Underline", "Comment"],
            ],
        ],
        [
            "PDF Watermark",
            "Overlay diagonal translucent text across selected pages.",
            ["Watermark=DRAFT", "#Size=55"],
        ],
        [
            "PDF Page Numbers",
            "Stamp page numbers with an optional prefix and total.",
            ["Prefix=Page ", "?Include total=1"],
        ],
        [
            "PDF Header Footer",
            "Set headers and footers with {file}, {date} and {page} placeholders.",
            ["Header={file}", "Footer={page}"],
        ],
        ["PDF Add Date", "Add the current date or your own date label.", ["Date (blank for today)"]],
        [
            "PDF Bates",
            "Assign padded, sequential document numbers with a prefix.",
            ["Prefix=DOC-", "#First=1", "#Digits=6"],
        ],
    ]) {
        t(n, d, [file, pages, ...a], async ([f, s, v, x, y, z, m], ctx) => {
            let doc = await read(f),
                font = await doc.embedFont(StandardFonts.Helvetica);
            let j = 0;
            for (const i of selected(doc, s)) {
                let p = doc.getPage(i),
                    { width, height } = p.getSize();
                function draw(text, left = 24, bottom = 24, size = 12, opts = {}) {
                    if (text) p.drawText(text, { font, x: left, y: bottom, size, ...opts });
                }
                if (n === "PDF Annotate" && m !== "Comment")
                    p.drawRectangle({
                        x,
                        y,
                        width: z,
                        height: m === "Underline" ? 2 : 16,
                        color: m === "Underline" ? rgb(0.1, 0.2, 0.8) : rgb(1, 0.9, 0),
                        opacity: 0.45,
                    });
                else if (n === "PDF Watermark")
                    draw(v, width * 0.18, height * 0.35, x, { rotate: degrees(35), opacity: 0.24 });
                else if (n === "PDF Page Numbers") draw(v + (i + 1) + (x ? " / " + doc.getPageCount() : ""));
                else if (n === "PDF Header Footer") {
                    const label = (str) =>
                        str
                            .replaceAll("{file}", f.name)
                            .replaceAll("{date}", new Date().toLocaleDateString())
                            .replaceAll("{page}", i + 1);
                    draw(label(v), 24, height - 30);
                    draw(label(x));
                } else if (n === "PDF Add Date") draw(v || new Date().toLocaleDateString());
                else if (n === "PDF Bates") draw(v + String(x + j++).padStart(Math.min(y, 24), "0"));
                else draw(v, x, y, n === "PDF Annotate" ? 14 : z);
            }
            return save(doc, ctx);
        });
    }
    t(
        "PDF Crop",
        "Trim equal margins from each crop box in PDF points. This hides content without removing it.",
        [file, "#Inset pt=24"],
        async ([f, x], ctx) => {
            let doc = await read(f);
            for (let p of doc.getPages()) {
                let b = p.getCropBox();
                if (Math.min(b.width, b.height) <= 2 * x) throw Error("Inset is too large.");
                p.setCropBox(b.x + x, b.y + x, b.width - 2 * x, b.height - 2 * x);
            }
            return save(doc, ctx);
        },
    );
    for (const [n, d] of [
        ["PDF N Up", "Fit several source pages on each A4 sheet."],
        ["PDF Booklet", "Order two-up landscape sheets for duplex printing and folding."],
        ["PDF Resize", "Scale page content proportionally to a standard paper size."],
        ["PDF Margins", "Expand the canvas around every page by a fixed number of points."],
    ])
        t(
            n,
            d,
            [
                file,
                ...(n === "PDF N Up"
                    ? [["Per sheet", "2", "4", "6", "9", "16"]]
                    : n === "PDF Resize"
                      ? [["Paper", "A4", "Letter", "A3", "A5", "Legal"]]
                      : n === "PDF Margins"
                        ? ["#Margin pt=24"]
                        : []),
            ],
            async ([f, s], ctx) => {
                let doc = await read(f),
                    out = await PDFDocument.create(),
                    list = doc.getPages();
                if (n === "PDF Booklet") {
                    while (list.length % 4) list.push(null);
                    let ordered = [];
                    while (list.length) ordered.push(list.pop(), list.shift(), list.shift(), list.pop());
                    list = ordered;
                }
                const count = n === "PDF Booklet" ? 2 : n === "PDF N Up" ? +s : 1,
                    cols = count === 6 ? 2 : Math.ceil(Math.sqrt(count)),
                    rows = count / cols;
                for (let i = 0; i < list.length; i += count) {
                    const [width, height] =
                            n === "PDF Margins"
                                ? [list[i].getWidth() + 2 * s, list[i].getHeight() + 2 * s]
                                : count === 2
                                  ? [842, 595]
                                  : PageSizes[n === "PDF Resize" ? s : "A4"],
                        page = out.addPage([width, height]),
                        w = width / cols,
                        h = height / rows;
                    for (let j = 0; j < count; j++) {
                        let src = list[i + j];
                        if (!src?.node.Contents()) continue;
                        let img = await out.embedPage(src),
                            scale = n === "PDF Margins" ? 1 : Math.min(w / img.width, h / img.height),
                            size = img.scale(scale);
                        page.drawPage(img, {
                            ...size,
                            x: (j % cols) * w + (w - size.width) / 2,
                            y: height - (Math.floor(j / cols) + 1) * h + (h - size.height) / 2,
                        });
                    }
                }
                return save(out, ctx);
            },
        );
};
