const assert = require("node:assert/strict");
const test = require("node:test");
const { degrees, PDFDocument } = require("pdf-lib");
const {
    MAX_PDF_BATCH_BYTES,
    MAX_PDF_FILE_BYTES,
    MAX_PDF_FILES,
    buildPdfFromPages,
    extractPdfPages,
    formatPdfBytes,
    parsePageRanges,
    readPdfFile,
    validatePdfFiles
} = require("../public/pdfTools.js");

async function createPdf(pageCount) {
    const pdf = await PDFDocument.create();
    for (let index = 0; index < pageCount; index += 1) {
        pdf.addPage([300 + index, 400]);
    }
    return pdf.save();
}

test("page ranges support ordered pages, ranges, empty-as-all, and deduplication", () => {
    assert.deepEqual(parsePageRanges("3, 1-2, 2", 4), [3, 1, 2]);
    assert.deepEqual(parsePageRanges("", 3), [1, 2, 3]);
});

test("page ranges reject malformed and out-of-bounds selections", () => {
    assert.throws(() => parsePageRanges("1-x", 4), /page numbers or ranges/);
    assert.throws(() => parsePageRanges("0, 2", 4), /between 1 and 4/);
    assert.throws(() => parsePageRanges("4-2", 4), /between 1 and 4/);
    assert.throws(() => parsePageRanges("5", 4), /between 1 and 4/);
});

test("PDF file reading checks the signature within the first 1024 bytes", async () => {
    const header = `${"metadata ".repeat(50)}%PDF-1.7\n`;
    const bytes = await readPdfFile(new File([header, "pdf data"], "sample.pdf"));
    assert.ok(new TextDecoder().decode(bytes).includes("%PDF-"));

    await assert.rejects(
        () => readPdfFile(new File(["not a PDF"], "fake.pdf")),
        /valid PDF header/
    );
});

test("PDF file validation enforces extension, per-file, batch, and count limits", () => {
    assert.throws(() => validatePdfFiles([]), /at least one PDF/);
    assert.throws(() => validatePdfFiles([{ name: "notes.txt", size: 10 }]), /Only PDF/);
    assert.throws(() => validatePdfFiles([{ name: "large.pdf", size: MAX_PDF_FILE_BYTES + 1 }]), /Each PDF/);
    assert.throws(() => validatePdfFiles([
        { name: "one.pdf", size: MAX_PDF_BATCH_BYTES / 3 + 1 },
        { name: "two.pdf", size: MAX_PDF_BATCH_BYTES / 3 + 1 },
        { name: "three.pdf", size: MAX_PDF_BATCH_BYTES / 3 + 1 }
    ]), /must total no more than/);
    assert.throws(() => validatePdfFiles(
        Array.from({ length: MAX_PDF_FILES + 1 }, (_, index) => ({ name: `${index}.pdf`, size: 1 }))
    ), /no more than/);
    assert.doesNotThrow(() => validatePdfFiles([{ name: "report.PDF", size: 100 }]));
    assert.doesNotThrow(() => validatePdfFiles([{ name: "boundary.pdf", size: MAX_PDF_FILE_BYTES }]));
    assert.equal(formatPdfBytes(0), "0 B");
    assert.equal(formatPdfBytes(1536), "1.5 KB");
});

test("PDF page extraction preserves the requested order and rotations", async () => {
    const bytes = await createPdf(3);
    const extracted = await extractPdfPages(bytes, [3, 1], { 3: 90 });
    const result = await PDFDocument.load(extracted);

    assert.equal(result.getPageCount(), 2);
    assert.equal(result.getPage(0).getWidth(), 302);
    assert.equal(result.getPage(1).getWidth(), 300);
    assert.equal(result.getPage(0).getRotation().angle, 90);
});

test("PDF merging combines selected pages in supplied document order", async () => {
    const first = await createPdf(2);
    const second = await createPdf(1);
    const merged = await buildPdfFromPages([
        { bytes: first, pages: [{ pageNumber: 2, rotation: 180 }] },
        { bytes: second, pages: [{ pageNumber: 1, rotation: 0 }] }
    ]);
    const result = await PDFDocument.load(merged);

    assert.equal(result.getPageCount(), 2);
    assert.equal(result.getPage(0).getWidth(), 301);
    assert.equal(result.getPage(0).getRotation().angle, 180);
});

test("PDF generation rejects empty selections and invalid rotations", async () => {
    const bytes = await createPdf(1);
    await assert.rejects(() => extractPdfPages(bytes, []), /at least one page/);
    await assert.rejects(() => buildPdfFromPages([{
        bytes,
        pages: [{ pageNumber: 1, rotation: 45 }]
    }]), /multiple of 90/);

    const alreadyRotated = await PDFDocument.load(bytes);
    alreadyRotated.getPage(0).setRotation(degrees(90));
    const rotatedBytes = await alreadyRotated.save();
    const result = await extractPdfPages(rotatedBytes, [1], { 1: 90 });
    assert.equal((await PDFDocument.load(result)).getPage(0).getRotation().angle, 180);
});
