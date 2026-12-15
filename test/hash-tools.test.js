const assert = require("node:assert/strict");
const test = require("node:test");
const {
    HASH_CHUNK_BYTES,
    MAX_HASH_FILE_BYTES,
    compareSha256,
    hashFileSha256
} = require("../public/hashTools.js");

test("SHA-256 hashes incrementally and reports chunk progress", async () => {
    const content = Buffer.from("abc");
    const progress = [];
    let reads = 0;
    const file = {
        size: content.length,
        slice(start, end) {
            reads += 1;
            return new Blob([content.subarray(start, end)]);
        }
    };
    const digest = await hashFileSha256(file, {
        chunkBytes: 2,
        onProgress: value => progress.push(value)
    });

    assert.equal(digest, "ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad");
    assert.equal(reads, 2);
    assert.deepEqual(progress, [67, 100]);
    assert.equal(HASH_CHUNK_BYTES, 4 * 1024 * 1024);
});

test("SHA-256 handles empty files and rejects oversized or unreadable files", async () => {
    const emptyFile = { size: 0, slice: () => { throw new Error("should not read empty file"); } };
    const progress = [];
    assert.equal(
        await hashFileSha256(emptyFile, { onProgress: value => progress.push(value) }),
        "e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855"
    );
    assert.deepEqual(progress, [100]);
    await assert.rejects(() => hashFileSha256({ size: MAX_HASH_FILE_BYTES + 1, slice() {} }), /hashing limit/);
    await assert.rejects(() => hashFileSha256({ size: 10 }), /read the selected file in chunks/);
});

test("SHA-256 comparison validates digest format and ignores letter case", () => {
    const digest = "a".repeat(64);
    assert.equal(compareSha256(digest, digest.toUpperCase()), true);
    assert.equal(compareSha256(digest, "b".repeat(64)), false);
    assert.throws(() => compareSha256(digest, "not-a-hash"), /64-character SHA-256/);
});
