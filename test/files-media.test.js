const test = require("node:test");
const assert = require("node:assert/strict");
const { pack, inspect, extract, validateName } = require("../public/archiveTools");
const { wav, range } = require("../public/fileTools");

test("ZIP creation, inspection and individual extraction round-trip text and bytes", async t => {
    const zip = await pack([new File(["hello"], "test.txt"), new File([Uint8Array.of(1, 2, 255)], "binary.bin")]);
    const archive = await inspect(zip);
    t.after(archive.close);
    assert.deepEqual(archive.entries.map(entry => entry.filename), ["test.txt", "binary.bin"]);
    assert.equal(await (await extract(archive.entries[0])).text(), "hello");
    const data = await (await extract(archive.entries[1])).arrayBuffer();
    assert.deepEqual([...new Uint8Array(data)], [1, 2, 255]);
});

test("archive limits reject traversal, duplicates, invalid content and misleading sizes", async () => {
    assert.throws(() => validateName("folder/../data"));
    assert.throws(() => validateName("C:\\data"));
    assert.equal(validateName("folder/test.md"), "test.md");
    await assert.rejects(inspect(new Blob(["bad"])));
    await assert.rejects(pack([]), /Choose/);
    await assert.rejects(pack([{ size: 60 * 1024 * 1024 }]), /50 MB/);
    const file = new File(["sample"], "test");
    await assert.rejects(pack([file, file]), /duplicate/);
    await assert.rejects(extract({ uncompressedSize: 1, getData: stream =>
        stream.getWriter().write(Uint8Array.of(1, 2)) }), /size/);
});

test("WAV export trims, interleaves stereo samples and clips peaks", async () => {
    const buffer = {
        duration: 1, length: 4, sampleRate: 4, numberOfChannels: 2,
        getChannelData: i => i ? [0, 1.1, 0, 0] : [0, -1, 0.5, 0]
    };
    const blob = wav(buffer, 0.25, 0.75);
    assert.equal(blob.type, "audio/wav");
    const data = new DataView(await blob.arrayBuffer());
    assert.equal(data.byteLength, 52);
    assert.equal(data.getUint16(22, true), 2);
    assert.equal(data.getUint32(40, true), 8);
    assert.deepEqual([44, 46, 48, 50].map(index => data.getInt16(index, true)), [-32768, 32767, 16384, 0]);
    for (const [start, end] of [[-1, 0], [0.6, 0.5], [0, 2], [0, NaN], [0, 0.001]]) {
        assert.throws(() => range(buffer, start, end));
    }
});
