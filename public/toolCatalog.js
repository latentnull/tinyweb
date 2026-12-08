const toolCatalog = [
    {
        id: "short-link",
        name: "Shorten a link",
        category: "Links",
        keywords: ["url", "short link", "redirect", "expiry"],
        description: "Create a shorter link and choose when it expires.",
        processing: "server",
        processingLabel: "Server-backed",
        route: "#urlInput"
    },
    {
        id: "file-sharing",
        name: "Share a file",
        category: "Sharing",
        keywords: ["upload", "file", "private", "expiry"],
        description: "Create a private share link for a file.",
        processing: "server",
        processingLabel: "Uploads to Tinyweb",
        route: "#fileInput"
    },
    {
        id: "clipboard-sharing",
        name: "Share clipboard text",
        category: "Sharing",
        keywords: ["clipboard", "paste", "text", "code"],
        description: "Move text between devices with an expiring code.",
        processing: "server",
        processingLabel: "Server-backed",
        route: "#clipboardInput"
    },
    {
        id: "json-formatter",
        name: "Format JSON",
        category: "Developer",
        keywords: ["pretty print", "minify", "validate", "indent", "data"],
        description: "Validate, pretty-print, or minify JSON in your browser.",
        processing: "local",
        processingLabel: "Runs in your browser",
        route: "#jsonInput"
    },
    {
        id: "base64",
        name: "Encode or decode Base64",
        category: "Utilities",
        keywords: ["developer", "text", "encode", "decode"],
        description: "Convert text to or from Base64 in your browser.",
        processing: "local",
        processingLabel: "Runs in your browser",
        route: "#base64Input"
    },
    {
        id: "qr-code",
        name: "Create a QR code",
        category: "Utilities",
        keywords: ["qr", "qrcode", "code", "url", "text"],
        description: "Turn text or a link into a downloadable QR code.",
        processing: "local",
        processingLabel: "Runs in your browser",
        route: "#qrInput"
    }
];

function getToolCategories(tools = toolCatalog) {
    return ["All", ...new Set(tools.map(tool => tool.category))];
}

function filterToolCatalog(query = "", category = "All", tools = toolCatalog) {
    const normalizedQuery = typeof query === "string" ? query.trim().toLowerCase() : "";

    return tools.filter(tool => {
        if (category !== "All" && tool.category !== category) {
            return false;
        }
        if (!normalizedQuery) {
            return true;
        }

        const searchableText = [
            tool.name,
            tool.category,
            tool.description,
            tool.processingLabel,
            ...tool.keywords
        ].join(" ").toLowerCase();

        return searchableText.includes(normalizedQuery);
    });
}

module.exports = {
    filterToolCatalog,
    getToolCategories,
    toolCatalog
};
