const { sha256 } = require("@noble/hashes/sha256");

const MAX_HASH_FILE_BYTES = 2 * 1024 * 1024 * 1024;
const HASH_CHUNK_BYTES = 4 * 1024 * 1024;
const SHA256_PATTERN = /^[a-f\d]{64}$/i;

async function hashFileSha256(file, {
    chunkBytes = HASH_CHUNK_BYTES,
    maxBytes = MAX_HASH_FILE_BYTES,
    onProgress = () => {}
} = {}) {
    if (!file || !Number.isSafeInteger(file.size) || file.size < 0) {
        throw new Error("Choose a valid file to hash.");
    }
    if (!Number.isSafeInteger(maxBytes) || maxBytes < 0 || file.size > maxBytes) {
        throw new Error(`The selected file exceeds the ${formatBytes(maxBytes)} hashing limit.`);
    }
    if (!Number.isInteger(chunkBytes) || chunkBytes < 1) {
        throw new Error("Hash chunk size must be a positive whole number.");
    }
    if (typeof file.slice !== "function") {
        throw new Error("This browser cannot read the selected file in chunks.");
    }

    const hash = sha256.create();
    if (file.size === 0) {
        onProgress(100);
    }
    for (let offset = 0; offset < file.size; offset += chunkBytes) {
        const chunk = await file.slice(offset, Math.min(offset + chunkBytes, file.size)).arrayBuffer();
        hash.update(new Uint8Array(chunk));
        onProgress(Math.round((Math.min(offset + chunkBytes, file.size) / file.size) * 100));
    }
    return Array.from(hash.digest(), byte => byte.toString(16).padStart(2, "0")).join("");
}

function formatBytes(bytes) {
    if (!Number.isFinite(bytes) || bytes < 0) return "";
    if (bytes < 1024) return `${Math.round(bytes)} B`;
    if (bytes < 1024 ** 2) return `${(bytes / 1024).toFixed(1)} KB`;
    if (bytes < 1024 ** 3) return `${(bytes / (1024 ** 2)).toFixed(1)} MB`;
    return `${(bytes / (1024 ** 3)).toFixed(1)} GB`;
}

function compareSha256(actual, expected) {
    const normalized = typeof expected === "string" ? expected.trim() : "";
    if (!SHA256_PATTERN.test(normalized)) {
        throw new Error("Enter a valid 64-character SHA-256 hexadecimal digest.");
    }
    return typeof actual === "string" && SHA256_PATTERN.test(actual)
        && actual.toLowerCase() === normalized.toLowerCase();
}

module.exports = {
    HASH_CHUNK_BYTES,
    MAX_HASH_FILE_BYTES,
    compareSha256,
    formatBytes,
    hashFileSha256
};
