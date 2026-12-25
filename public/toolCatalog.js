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
        id: "csv-json-converter",
        name: "Convert CSV and JSON",
        category: "Developer",
        keywords: ["table", "spreadsheet", "comma-separated", "data", "headers"],
        description: "Convert CSV and JSON with delimiter and header options.",
        processing: "local",
        processingLabel: "Runs in your browser",
        route: "#csvInput"
    },
    {
        id: "image-compressor",
        name: "Compress images",
        category: "Images",
        keywords: ["reduce size", "optimize", "batch", "jpg", "png", "webp"],
        description: "Compress a batch of images and compare output size.",
        processing: "local",
        processingLabel: "Runs in your browser",
        route: "#compressorFiles"
    },
    {
        id: "image-converter",
        name: "Convert image formats",
        category: "Images",
        keywords: ["jpg", "jpeg", "png", "webp", "convert", "batch"],
        description: "Convert local JPG, PNG, and WebP images.",
        processing: "local",
        processingLabel: "Runs in your browser",
        route: "#converterFiles"
    },
    {
        id: "image-resizer",
        name: "Resize images",
        category: "Images",
        keywords: ["width", "height", "percentage", "aspect ratio", "crop"],
        description: "Resize images with aspect-ratio and fit controls.",
        processing: "local",
        processingLabel: "Runs in your browser",
        route: "#resizeFiles"
    },
    {
        id: "color-converter",
        name: "Convert colors",
        category: "Design",
        keywords: ["hex", "rgb", "hsl", "contrast", "accessibility"],
        description: "Convert color values and check text contrast.",
        processing: "local",
        processingLabel: "Runs in your browser",
        route: "#colorHex"
    },
    {
        id: "password-generator",
        name: "Generate a password",
        category: "Security",
        keywords: ["password", "passphrase", "random", "secure", "crypto"],
        description: "Generate a strong password or memorable passphrase locally.",
        processing: "local",
        processingLabel: "Runs in your browser",
        route: "#passwordLength"
    },
    {
        id: "file-hash-checker",
        name: "Check a file hash",
        category: "Security",
        keywords: ["sha256", "sha-256", "checksum", "digest", "verify", "integrity"],
        description: "Calculate and compare a file's SHA-256 digest in safe chunks.",
        processing: "local",
        processingLabel: "Runs in your browser",
        route: "#hashFileInput"
    },
    {
        id: "pdf-merge",
        name: "Merge PDFs",
        category: "Documents",
        keywords: ["pdf", "combine", "reorder", "pages", "rotate"],
        description: "Merge local PDFs after selecting, reordering, and rotating pages.",
        processing: "local",
        processingLabel: "Runs in your browser",
        route: "#mergePdfFiles"
    },
    {
        id: "pdf-split",
        name: "Split or rotate a PDF",
        category: "Documents",
        keywords: ["pdf", "extract", "split", "page range", "rotate"],
        description: "Extract page ranges or split a local PDF into individual pages.",
        processing: "local",
        processingLabel: "Runs in your browser",
        route: "#splitPdfFile"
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
        name: "Create a custom QR code",
        category: "Utilities",
        keywords: ["qr", "qrcode", "wifi", "vcard", "svg", "png", "error correction"],
        description: "Create crisp, customizable QR codes for text, Wi-Fi, or contacts.",
        processing: "local",
        processingLabel: "Runs in your browser",
        route: "#qrInput"
    },
    {
        id: "unit-converter",
        name: "Convert units",
        category: "Utilities",
        keywords: ["length", "mass", "temperature", "area", "volume", "speed", "data", "time"],
        description: "Convert values across common measurement and data units.",
        processing: "local",
        processingLabel: "Runs in your browser",
        route: "#unitCategory"
    },
    {
        id: "url-encoder",
        name: "Encode or inspect a URL",
        category: "Developer",
        keywords: ["url", "uri", "encode", "decode", "query", "parameters"],
        description: "Encode or decode URL text and inspect HTTP query parameters.",
        processing: "local",
        processingLabel: "Runs in your browser",
        route: "#urlToolInput"
    },
    {
        id: "timestamp-converter",
        name: "Convert timestamps",
        category: "Developer",
        keywords: ["epoch", "unix", "timestamp", "utc", "iso", "relative", "date"],
        description: "Convert epoch seconds, milliseconds, or ISO dates to readable times.",
        processing: "local",
        processingLabel: "Runs in your browser",
        route: "#timestampInput"
    },
    {
        id: "text-counter",
        name: "Text Counter",
        category: "Text",
        keywords: ["word count", "character count", "sentences", "reading time"],
        description: "Count words, characters and sentences and estimate reading time.",
        processing: "local",
        processingLabel: "Runs in your browser",
        route: "#counterInput"
    },
    {
        id: "text-cleaner",
        name: "Text Cleaner",
        category: "Text",
        keywords: ["trim", "normalize", "deduplicate", "duplicates", "uppercase", "lowercase"],
        description: "Clean up whitespace, change case and sort or deduplicate lines.",
        processing: "local",
        processingLabel: "Runs in your browser",
        route: "#cleanerInput"
    }
];

const extraTools = [
    ["replace", "Find and Replace", "Text", "Search plain text or use a regular expression.", "find substitute regex", "replaceText"],
    ["diff", "Diff Checker", "Text", "Compare lines and highlight additions and removals.", "compare difference", "diffBefore"],
    ["tags", "Hashtag Organizer", "Text", "Clean, sort and count unique hashtags.", "social tags duplicates", "tagsText"],
    ["gradient", "CSS Gradient Generator", "Design", "Mix color stops in linear or radial gradients.", "background angle", "gradientType"],
    ["shadow", "Box Shadow Generator", "Design", "Stack shadows and copy the CSS.", "css blur layer", "shadowX"],
    ["zip", "ZIP Create / Extract", "Files", "Pack files or inspect and extract a ZIP archive.", "compress unzip archive", "zipFiles"],
    ["audio", "Audio Trimmer", "Media", "Select a clip, listen and export WAV audio.", "music cut waveform", "audioFile"],
    ["resume", "Resume / CV Builder", "Career", "Prepare a printable resume with a live preview.", "curriculum vitae job", "resumeName"],
    ["invoice", "Quote / Invoice Generator", "Business", "Price line items, apply discounts and calculate tax.", "estimate billing receipt", "invoiceType"],
    ["post", "Social Post Checker", "Social", "Check post length, hashtags and mentions.", "bluesky threads character limit", "postText"],
    ["video", "Video Frame Capture", "Media", "Seek through video and export a full-size PNG.", "screenshot snapshot", "videoFile"],
    ["markup", "HTML / XML Formatter", "Developer", "Check and format markup in your browser.", "validate beautify", "markupText"],
    ["code", "SQL / CSS Formatter", "Developer", "Format queries and style sheets.", "database stylesheet beautify", "codeText"],
    ["regex", "Regex Tester", "Developer", "Inspect regular expression matches and capture groups.", "pattern regexp", "regexPattern"],
    ["uuid", "UUID Generator", "Developer", "Create random version 4 UUIDs.", "guid identifier", "uuidCount"],
    ["jwt", "JWT Decoder", "Developer", "Inspect a token header and payload without verification.", "json web token claims", "jwtText"]
].map(([id, name, category, description, keywords, input]) => ({
    id, name, category, description, keywords: keywords.split(" "),
    processing: "local", processingLabel: "Runs in your browser", route: "#" + input
}));
toolCatalog.push(...extraTools);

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
    extraTools,
    filterToolCatalog,
    getToolCategories,
    toolCatalog
};
