const toolCatalog = [
    {
        id: "short-link",
        name: "Shorten a link",
        category: "Links",
        keywords: ["url", "short link", "redirect", "expiry"],
        description: "Turn a long URL into a compact link with an expiration date.",
        processing: "server",
        processingLabel: "Server-backed",
        route: "#urlInput"
    },
    {
        id: "file-sharing",
        name: "Share a file",
        category: "Sharing",
        keywords: ["upload", "file", "private", "expiry"],
        description: "Upload a file to Tinyweb and choose how long its private link lasts.",
        processing: "server",
        processingLabel: "Uploads to Tinyweb",
        route: "#fileInput"
    },
    {
        id: "clipboard-sharing",
        name: "Share clipboard text",
        category: "Sharing",
        keywords: ["clipboard", "paste", "text", "code"],
        description: "Share a snippet across devices using a temporary code.",
        processing: "server",
        processingLabel: "Server-backed",
        route: "#clipboardInput"
    },
    {
        id: "json-formatter",
        name: "Format JSON",
        category: "Developer",
        keywords: ["pretty print", "minify", "validate", "indent", "data"],
        description: "Check JSON syntax, indent nested values or minify the result.",
        processing: "local",
        processingLabel: "Runs in your browser",
        route: "#jsonInput"
    },
    {
        id: "csv-json-converter",
        name: "Convert CSV and JSON",
        category: "Developer",
        keywords: ["table", "spreadsheet", "comma-separated", "data", "headers"],
        description: "Turn a spreadsheet into JSON records or export JSON as CSV.",
        processing: "local",
        processingLabel: "Runs in your browser",
        route: "#csvInput"
    },
    {
        id: "image-compressor",
        name: "Compress images",
        category: "Images",
        keywords: ["reduce size", "optimize", "batch", "jpg", "png", "webp"],
        description: "Reduce JPG, PNG or WebP file sizes and compare quality before downloading.",
        processing: "local",
        processingLabel: "Runs in your browser",
        route: "#compressorFiles"
    },
    {
        id: "image-converter",
        name: "Convert image formats",
        category: "Images",
        keywords: ["jpg", "jpeg", "png", "webp", "convert", "batch"],
        description: "Export a batch of images in a different format with adjustable quality.",
        processing: "local",
        processingLabel: "Runs in your browser",
        route: "#converterFiles"
    },
    {
        id: "image-resizer",
        name: "Resize images",
        category: "Images",
        keywords: ["width", "height", "percentage", "aspect ratio", "crop"],
        description: "Change dimensions by pixel count or percentage while controlling aspect ratio.",
        processing: "local",
        processingLabel: "Runs in your browser",
        route: "#resizeFiles"
    },
    {
        id: "color-converter",
        name: "Convert colors",
        category: "Design",
        keywords: ["hex", "rgb", "hsl", "contrast", "accessibility"],
        description: "Translate HEX, RGB and HSL colors and check contrast.",
        processing: "local",
        processingLabel: "Runs in your browser",
        route: "#colorHex"
    },
    {
        id: "password-generator",
        name: "Generate a password",
        category: "Security",
        keywords: ["password", "passphrase", "random", "secure", "crypto"],
        description: "Create a random password using your choice of length and character groups.",
        processing: "local",
        processingLabel: "Runs in your browser",
        route: "#passwordLength"
    },
    {
        id: "file-hash-checker",
        name: "Check a file hash",
        category: "Security",
        keywords: ["sha256", "sha-256", "checksum", "digest", "verify", "integrity"],
        description: "Calculate a local SHA-256 digest and compare it with an expected checksum.",
        processing: "local",
        processingLabel: "Runs in your browser",
        route: "#hashFileInput"
    },
    {
        id: "pdf-merge",
        name: "Merge PDFs",
        category: "Documents",
        keywords: ["pdf", "combine", "reorder", "pages", "rotate"],
        description: "Arrange and rotate pages from several PDFs before saving one document.",
        processing: "local",
        processingLabel: "Runs in your browser",
        route: "#mergePdfFiles"
    },
    {
        id: "pdf-split",
        name: "Split or rotate a PDF",
        category: "Documents",
        keywords: ["pdf", "extract", "split", "page range", "rotate"],
        description: "Extract page ranges and rotate selected pages into a new PDF.",
        processing: "local",
        processingLabel: "Runs in your browser",
        route: "#splitPdfFile"
    },
    {
        id: "base64",
        name: "Encode or decode Base64",
        category: "Utilities",
        keywords: ["developer", "text", "encode", "decode"],
        description: "Convert UTF-8 text to Base64 or restore the original message.",
        processing: "local",
        processingLabel: "Runs in your browser",
        route: "#base64Input"
    },
    {
        id: "qr-code",
        name: "Create a custom QR code",
        category: "Utilities",
        keywords: ["qr", "qrcode", "wifi", "vcard", "svg", "png", "error correction"],
        description: "Customize a QR code for a link, contact or Wi-Fi network and export it.",
        processing: "local",
        processingLabel: "Runs in your browser",
        route: "#qrInput"
    },
    {
        id: "unit-converter",
        name: "Convert units",
        category: "Utilities",
        keywords: ["length", "mass", "temperature", "area", "volume", "speed", "data", "time"],
        description: "Convert measurements between compatible units across eight categories.",
        processing: "local",
        processingLabel: "Runs in your browser",
        route: "#unitCategory"
    },
    {
        id: "url-encoder",
        name: "Encode or inspect a URL",
        category: "Developer",
        keywords: ["url", "uri", "encode", "decode", "query", "parameters"],
        description: "Read query parameters or escape and restore URL components.",
        processing: "local",
        processingLabel: "Runs in your browser",
        route: "#urlToolInput"
    },
    {
        id: "timestamp-converter",
        name: "Convert timestamps",
        category: "Developer",
        keywords: ["epoch", "unix", "timestamp", "utc", "iso", "relative", "date"],
        description: "Switch between Unix time, ISO dates and local time.",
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
        description: "Normalize whitespace, remove duplicates and adjust capitalization.",
        processing: "local",
        processingLabel: "Runs in your browser",
        route: "#cleanerInput"
    }
];

const extraTools = [
    ["replace", "Find and Replace", "Text", "Replace literal phrases or regex matches and review the replacement count.", "find substitute regex", "replaceText"],
    ["diff", "Diff Checker", "Text", "Compare two versions line by line to find additions and deletions.", "compare difference", "diffBefore"],
    ["tags", "Hashtag Organizer", "Text", "Turn a list of tags into a sorted set without duplicates.", "social tags duplicates", "tagsText"],
    ["gradient", "CSS Gradient Generator", "Design", "Preview a linear or radial gradient and copy its CSS stops.", "background angle", "gradientType"],
    ["shadow", "Box Shadow Generator", "Design", "Build a layered CSS shadow by adjusting offset, blur and spread.", "css blur layer", "shadowX"],
    ["zip", "ZIP Create / Extract", "Files", "Create a ZIP from selected files or inspect and extract archive entries.", "compress unzip archive", "zipFiles"],
    ["audio", "Audio Trimmer", "Media", "Audition a region of an audio track and save that selection as WAV.", "music cut waveform", "audioFile"],
    ["resume", "Resume / CV Builder", "Career", "Arrange work history, skills and contact details for printing.", "curriculum vitae job", "resumeName"],
    ["invoice", "Quote / Invoice Generator", "Business", "Prepare an itemized quote or invoice with discounts and taxes.", "estimate billing receipt", "invoiceType"],
    ["post", "Social Post Checker", "Social", "Check a draft against a character limit and count tags and mentions.", "bluesky threads character limit", "postText"],
    ["video", "Video Frame Capture", "Media", "Select a timestamp and save a full-resolution PNG from a video.", "screenshot snapshot", "videoFile"],
    ["markup", "HTML / XML Formatter", "Developer", "Validate and reindent HTML or XML for easier review.", "validate beautify", "markupText"],
    ["code", "SQL / CSS Formatter", "Developer", "Apply consistent spacing and indentation to SQL or CSS.", "database stylesheet beautify", "codeText"],
    ["regex", "Regex Tester", "Developer", "Test a pattern against sample text and inspect matches and captured groups.", "pattern regexp", "regexPattern"],
    ["uuid", "UUID Generator", "Developer", "Generate a batch of independent version 4 identifiers.", "guid identifier", "uuidCount"],
    ["jwt", "JWT Decoder", "Developer", "Read a JWT header and claims locally without validating its signature.", "json web token claims", "jwtText"]
].map(([id, name, category, description, keywords, input]) => ({
    id, name, category, description, keywords: keywords.split(" "),
    processing: "local", processingLabel: "Runs in your browser", route: "#" + input
}));
const {extensions}=require("./catalogExtensions");
toolCatalog.push(...extraTools,...extensions);

const aliases = {
    "image-compressor": ["Image Compressor"],
    "image-resizer": ["Image Resizer"],
    "image-converter": ["Image Converter"],
    "pdf-merge": ["Merge PDF"],
    "pdf-split": ["Split PDF", "Rotate PDF"],
    "json-formatter": ["JSON Formatter"],
    "url-encoder": ["URL Encoder / Decoder"],
    "timestamp-converter": ["Timestamp Converter", "Timestamp Converter (Developer)"],
    base64: ["Base64 Encoder / Decoder"],
    code: ["SQL Formatter", "CSS Formatter"],
    markup: ["XML Formatter", "HTML Formatter"],
    "text-counter": ["Word Counter"],
    diff: ["Text Diff"],
    replace: ["Find Replace"],
    "color-converter": ["Color Converter"],
    gradient: ["Gradient Generator"],
    shadow: ["Shadow Generator", "CSS Shadow"],
    resume: ["Résumé Layout"],
    zip: ["Create ZIP", "Extract ZIP", "ZIP Extractor", "ZIP archive"],
    "unit-converter": ["Unit Converter"],
    "qr-code": ["QR Code Generator", "QR Generator"],
    invoice: ["Quote Generator", "Invoice Generator"],
    post: ["Social Text Counter"],
    "password-generator": ["Password Generator"],
    "file-hash-checker": ["File SHA-256"],
    video: ["Video Screenshot", "Video Frame Extractor"],
};
for (const tool of toolCatalog) {
    tool.aliases = aliases[tool.id] || [];
    tool.keywords.push(...tool.aliases);
}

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
