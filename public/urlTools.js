function encodeUrlValue(value, { mode = "component", operation = "encode" } = {}) {
    if (typeof value !== "string") {
        throw new Error("Enter text or a URL to convert.");
    }
    const encode = operation === "encode";
    if (!encode && operation !== "decode") {
        throw new Error("Choose encode or decode.");
    }
    if (mode !== "component" && mode !== "url") {
        throw new Error("Choose component or full-URL mode.");
    }
    try {
        if (encode) {
            return mode === "component" ? encodeURIComponent(value) : encodeURI(value);
        }
        return mode === "component" ? decodeURIComponent(value) : decodeURI(value);
    } catch (error) {
        throw new Error(`Could not decode this value: ${error.message}`);
    }
}

function inspectUrlQuery(value) {
    if (typeof value !== "string" || value.trim() === "") {
        throw new Error("Enter a full URL to inspect.");
    }
    let url;
    try {
        url = new URL(value.trim());
    } catch {
        throw new Error("Enter a valid absolute URL, including its scheme.");
    }
    if (!["http:", "https:"].includes(url.protocol)) {
        throw new Error("Query inspection supports HTTP and HTTPS URLs.");
    }
    return {
        href: url.href,
        origin: url.origin,
        parameters: Array.from(url.searchParams, ([name, parameterValue]) => ({
            name,
            value: parameterValue
        }))
    };
}

module.exports = {
    encodeUrlValue,
    inspectUrlQuery
};
