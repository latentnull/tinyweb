function organizeTags(text) {
    return [...new Set(text.normalize("NFC").toLowerCase().split(/[\s,#;]+/u)
        .map(tag => tag.replace(/[^\p{L}\p{N}\p{M}_]/gu, ""))
        .filter(Boolean))].sort((a, b) => a.localeCompare(b, "en", { numeric: true }))
        .map(tag => "#" + tag);
}

function checkPost(text, limit) {
    if (!Number.isInteger(limit) || limit < 1 || limit > 100000) throw new Error("Use a limit from 1 to 100,000.");
    const parts = typeof Intl.Segmenter === "function"
        ? new Intl.Segmenter("en", { granularity: "grapheme" }).segment(text) : text;
    let length = 0;
    let preview = "";
    for (const part of parts) {
        if (++length <= limit) preview += part.segment ?? part;
    }
    return {
        length, preview,
        hashtags: text.match(/(?<![\p{L}\p{N}_])#[\p{L}\p{N}\p{M}_]+/gu)?.length || 0,
        mentions: text.match(/(?<![\p{L}\p{N}_])@[\p{L}\p{N}_][\p{L}\p{N}_.-]*/gu)?.length || 0
    };
}

function generateIds(count) {
    if (!Number.isInteger(count) || count < 1 || count > 100) throw new Error("Choose 1 to 100 IDs.");
    if (!globalThis.crypto?.randomUUID) throw new Error("UUID generation requires HTTPS or localhost.");
    return Array.from({ length: count }, () => globalThis.crypto.randomUUID()).join("\n");
}

function decodeToken(text) {
    const parts = text.trim().split(".");
    if (parts.length !== 3 || !/^[\w-]*$/.test(parts[2])) throw new Error("Expected a three-part JWT.");
    function decode(value) {
        if (!/^[\w-]+$/.test(value)) throw new Error("Invalid Base64URL segment.");
        const binary = atob(value.replace(/-/g, "+").replace(/_/g, "/"));
        const bytes = Uint8Array.from(binary, char => char.charCodeAt(0));
        const data = JSON.parse(new TextDecoder("utf-8", { fatal: true }).decode(bytes));
        if (!data || Array.isArray(data) || typeof data !== "object") throw new Error();
        return data;
    }
    try {
        return { header: decode(parts[0]), payload: decode(parts[1]) };
    } catch {
        throw new Error("The header and payload must be Base64URL-encoded JSON objects.");
    }
}

module.exports = { organizeTags, checkPost, generateIds, decodeToken };
