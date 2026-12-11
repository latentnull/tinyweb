const assert = require("node:assert/strict");
const test = require("node:test");
const {
    MAX_IMAGE_FILES,
    MAX_IMAGE_FILE_BYTES,
    MAX_IMAGE_BATCH_BYTES,
    MAX_IMAGE_PIXELS,
    computeResizeDimensions,
    createZipBlob,
    crc32,
    formatImageBytes,
    getImageFormat,
    getImageOutputName,
    processImageFile,
    validateImageFiles
} = require("../public/imageTools.js");

test("image format helpers normalize JPG and create safe output names", () => {
    assert.equal(getImageFormat("jpg").mimeType, "image/jpeg");
    assert.equal(getImageFormat("webp").supportsAlpha, true);
    assert.equal(getImageOutputName("C:\\photos\\family.photo.png", "jpeg", "compressed"), "family.photo-compressed.jpg");
    assert.throws(() => getImageFormat("gif"), /Choose JPG, PNG, or WebP/);
});

test("image selection validates formats, empty files, and batch limits", () => {
    assert.deepEqual(validateImageFiles([{ name: "photo.webp", type: "", size: 12 }]), [
        { name: "photo.webp", type: "", size: 12 }
    ]);
    assert.throws(() => validateImageFiles([]), /Choose at least one image/);
    assert.throws(() => validateImageFiles([{ name: "clip.gif", type: "image/gif", size: 12 }]), /not a supported/);
    assert.throws(() => validateImageFiles([{ name: "empty.png", type: "image/png", size: 0 }]), /larger than 0 bytes/);
    assert.throws(
        () => validateImageFiles(Array.from({ length: MAX_IMAGE_FILES + 1 }, () => ({ name: "a.png", type: "image/png", size: 1 }))),
        /no more than 20 images/
    );
    assert.throws(() => validateImageFiles([{ name: "large.png", type: "image/png", size: MAX_IMAGE_FILE_BYTES + 1 }]), /40 MB/);
    assert.throws(
        () => validateImageFiles([
            { name: "one.png", type: "image/png", size: MAX_IMAGE_BATCH_BYTES / 2 },
            { name: "two.png", type: "image/png", size: MAX_IMAGE_BATCH_BYTES / 2 + 1 }
        ]),
        /100 MB/
    );
});

test("image dimensions enforce browser memory and canvas limits", () => {
    assert.throws(() => computeResizeDimensions(10_000, 1, 200, 200), /dimensions must be at most/);
    assert.throws(() => computeResizeDimensions(7000, 7000, 200, 200), /pixels in total/);
    assert.equal(MAX_IMAGE_PIXELS, 24_000_000);
});

test("image fitting computes contain, cover, and stretch geometry", () => {
    const contain = computeResizeDimensions(400, 200, 200, 200, "contain");
    assert.deepEqual(
        [contain.canvasWidth, contain.canvasHeight, contain.destinationX, contain.destinationY, contain.destinationWidth, contain.destinationHeight],
        [200, 200, 0, 50, 200, 100]
    );
    const cover = computeResizeDimensions(400, 200, 200, 200, "cover");
    assert.deepEqual([cover.sourceX, cover.sourceY, cover.sourceWidth, cover.sourceHeight], [100, 0, 200, 200]);
    const stretch = computeResizeDimensions(400, 200, 200, 100, "stretch");
    assert.deepEqual([stretch.destinationWidth, stretch.destinationHeight], [200, 100]);
    assert.throws(() => computeResizeDimensions(400, 200, 200, 100, "other"), /Choose contain, cover, or stretch/);
    assert.throws(() => computeResizeDimensions(400, 200, 0, 100), /greater than zero/);
});

test("image processing validates format and quality before decoding", async () => {
    const image = { name: "source.png", type: "image/png", size: 12 };
    await assert.rejects(processImageFile(image, { format: "gif" }), /Choose JPG, PNG, or WebP/);
    await assert.rejects(processImageFile(image, { quality: 0 }), /between 10% and 100%/);
});

test("image byte sizes are human readable", () => {
    assert.equal(formatImageBytes(14), "14 B");
    assert.equal(formatImageBytes(1024), "1 KB");
    assert.equal(formatImageBytes(1536), "1.5 KB");
    assert.equal(formatImageBytes(2 * 1024 * 1024), "2 MB");
    assert.equal(formatImageBytes(-1), "");
});

test("ZIP CRC32 matches the standard check value", () => {
    assert.equal(crc32(new TextEncoder().encode("123456789")).toString(16), "cbf43926");
});

test("ZIP archive stores UTF-8 filenames and file bytes", async () => {
    const archive = await createZipBlob([
        { name: "hello.txt", blob: new Blob(["hello"]) },
        { name: "café.txt", blob: new Blob(["world"]) }
    ]);
    const bytes = new Uint8Array(await archive.arrayBuffer());
    const view = new DataView(bytes.buffer);

    assert.equal(archive.type, "application/zip");
    assert.equal(view.getUint32(0, true), 0x04034b50);
    assert.equal(view.getUint16(6, true), 0x0800);
    assert.equal(view.getUint32(14, true), crc32(new TextEncoder().encode("hello")));
    assert.equal(new TextDecoder().decode(bytes.slice(30, 39)), "hello.txt");
    assert.equal(new TextDecoder().decode(bytes.slice(39, 44)), "hello");

    const endOffset = bytes.length - 22;
    assert.equal(view.getUint32(endOffset, true), 0x06054b50);
    assert.equal(view.getUint16(endOffset + 10, true), 2);
});

test("ZIP creation rejects empty or invalid entries", async () => {
    await assert.rejects(createZipBlob([]), /Choose at least one/);
    await assert.rejects(createZipBlob([{ name: "../", blob: new Blob(["x"]) }]), /valid/);
});
