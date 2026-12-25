const { ZipReader, ZipWriter, BlobReader, BlobWriter } = require("@zip.js/zip.js");
const { downloadBlob, formatFileSize } = require("./localToolSupport.js");

const MAX_BYTES = 50 * 1024 * 1024;
const MAX_ENTRIES = 200;

function validateName(name) {
    if (!name || name.length > 512 || /[\\:\x00-\x1f]/.test(name)
        || name.split("/").some(part => !part || part === "." || part === "..")) {
        throw new Error("Unsafe or invalid archive path.");
    }
    return name.split("/").pop();
}

async function pack(files) {
    if (!files.length || files.length > MAX_ENTRIES || files.reduce((sum, file) => sum + file.size, 0) > MAX_BYTES) {
        throw new Error("Choose 1–200 files totaling at most 50 MB.");
    }
    const writer = new ZipWriter(new BlobWriter("application/zip"), { useWebWorkers: false });
    const names = new Set();
    for (const file of files) {
        const name = validateName(file.name);
        if (names.has(name)) throw new Error("Rename duplicate files before packing.");
        names.add(name);
        await writer.add(name, new BlobReader(file));
    }
    return writer.close();
}

async function inspect(file) {
    if (!file || file.size > MAX_BYTES + 1024 * 1024) throw new Error("Choose a ZIP no larger than 51 MB.");
    const reader = new ZipReader(new BlobReader(file), { useWebWorkers: false });
    const entries = [];
    let total = 0;
    let count = 0;
    try {
        for await (const entry of reader.getEntriesGenerator()) {
            if (++count > MAX_ENTRIES) throw new Error("Archive contains more than 200 entries.");
            if (entry.directory) continue;
            if (entry.encrypted) throw new Error("Encrypted archives are not supported.");
            validateName(entry.filename);
            total += entry.uncompressedSize;
            if (!Number.isSafeInteger(total) || total > MAX_BYTES) throw new Error("Extracted files exceed 50 MB.");
            entries.push(entry);
        }
        if (!entries.length) throw new Error("No files in this archive.");
        return { entries, close: () => reader.close() };
    } catch (error) {
        await reader.close();
        throw error;
    }
}

async function extract(entry) {
    let size = 0;
    const parts = [];
    const stream = new WritableStream({
        write(chunk) {
            size += chunk.length;
            if (size > MAX_BYTES || size > entry.uncompressedSize) throw new Error("Invalid extracted size.");
            parts.push(chunk.slice());
        }
    });
    await entry.getData(stream, { checkSignature: true, useWebWorkers: false });
    if (size !== entry.uncompressedSize) throw new Error("Incomplete file.");
    return new Blob(parts, { type: "application/octet-stream" });
}

function zip(ui) {
    ui.hint("Up to 200 entries and 50 MB uncompressed. Extract individual files without uploading.");
    const files = ui.field("Files", "Files to pack", "file", "", ui.body, { multiple: true });
    ui.button("Create ZIP", async () => {
        const blob = await pack([...files.files]);
        if (ui.active()) downloadBlob(blob, "tinyweb.zip");
    }, ui.body);
    const file = ui.field("Archive", "ZIP to inspect", "file", "", ui.body, { accept: ".zip,application/zip" });
    const list = ui.block("extraBody archiveList");
    let archive;
    function clear() {
        archive?.close();
        archive = null;
        list.replaceChildren();
    }
    ui.cleanup.push(clear);
    file.addEventListener("change", async () => {
        clear();
        const selected = file.files[0];
        if (!selected) return ui.message();
        ui.message("Reading ZIP…");
        try {
            const result = await inspect(selected);
            if (!ui.active() || selected !== file.files[0]) return result.close();
            archive = result;
            for (const entry of archive.entries) {
                const row = ui.block("extraGroup", list);
                row.append(ui.element("span", "", entry.filename + " · " + formatFileSize(entry.uncompressedSize)));
                ui.button("Extract", async () => {
                    const blob = await extract(entry);
                    if (ui.active() && result === archive) downloadBlob(blob, validateName(entry.filename));
                }, row);
            }
            ui.message(archive.entries.length + " files ready.");
        } catch (error) {
            if (selected === file.files[0]) ui.message("Cannot read ZIP. " + error.message, true);
        }
    });
}

module.exports = { zip, pack, inspect, extract, validateName };
