const { MAX_IMAGE_FILE_BYTES } = require("./imageTools");
const { MAX_PDF_FILE_BYTES } = require("./pdfTools");
const { MAX_HASH_FILE_BYTES } = require("./hashTools");

const MB = 1024 * 1024;
const textTypes = new Map([
    ["application/json", "json"],
    ["text/json", "json"],
    ["text/csv", "csv"],
    ["text/tab-separated-values", "tsv"],
    ["text/html", "html"],
    ["application/xml", "xml"],
    ["text/xml", "xml"],
    ["text/css", "css"],
    ["application/sql", "sql"],
    ["text/sql", "sql"],
]);
const workerTools = new Set(["replace", "diff", "regex", "markup", "code"]);

// Routing hints only. File contents stay untouched until the user chooses an action.
function matchFile({ name, type, size }, shareLimit = 25 * MB) {
    const extension = /\.([^.]+)$/.exec(name)?.[1].toLowerCase() || "";
    const mime = (type || "").split(";")[0].trim().toLowerCase();
    const format = textTypes.get(mime) || extension;
    const matches = [];
    const general = [];
    let note = "";
    const image = /^image\/(png|jpeg|webp)$/.test(mime) || /^(png|jpe?g|webp)$/.test(extension);
    const archive = /^(application\/(zip|x-zip-compressed))$/.test(mime) || extension === "zip";
    const audio = mime.startsWith("audio/") || /^(mp3|wav|ogg|flac|m4a|aac|opus|weba)$/.test(extension);
    const video = mime.startsWith("video/") || /^(mp4|m4v|webm|mov|ogv|avi|mkv)$/.test(extension);
    const text =
        mime.startsWith("text/") ||
        textTypes.has(mime) ||
        /^(txt|log|md|markdown|json|csv|tsv|html?|xml|css|sql|js|ts|jsx|tsx|py|yaml|yml|ini|srt|svg)$/.test(
            format,
        );
    if (!size) note = "The file is empty.";
    else if (image) {
        if (size <= MAX_IMAGE_FILE_BYTES)
            matches.push("image-compressor", "image-converter", "image-resizer");
        else note = "Image tools accept up to 40 MB.";
    } else if (extension === "pdf" || mime === "application/pdf") {
        if (extension !== "pdf") note = "PDF tools require a .pdf filename.";
        else if (size <= MAX_PDF_FILE_BYTES) matches.push("pdf-merge", "pdf-split");
        else note = "PDF tools accept up to 50 MB.";
    } else if (archive) {
        if (size <= 51 * MB) matches.push("zip");
        else note = "ZIP inspection accepts up to 51 MB.";
    } else if (audio && !mime.startsWith("video/")) {
        if (size <= 25 * MB) matches.push("audio");
        else note = "Audio trimming accepts up to 25 MB.";
    } else if (video) matches.push("video");
    else if (text) {
        if (size > MB) note = "Text imports are limited to 1 MB.";
        else {
            if (format === "json") matches.push("json-formatter");
            if (["csv", "tsv", "json"].includes(format)) matches.push("csv-json-converter");
            if (["htm", "html", "xml", "svg"].includes(format)) matches.push("markup");
            if (["css", "sql"].includes(format)) matches.push("code");
            matches.push("text-counter", "text-cleaner", "replace", "diff", "regex", "base64");
            // A byte count cannot distinguish ASCII from multibyte text. After
            // selection the worker enforces its own 100,000-character limit.
            if (size > 100000) note = "Some tools have a 100,000-character limit.";
        }
    }

    if (!archive && size <= 50 * MB) general.push("zip");
    if (size <= MAX_HASH_FILE_BYTES) general.push("file-hash-checker");
    if (size && size <= shareLimit) general.push("file-sharing");
    return { matches, general, note, format };
}

function textOptions(id, format) {
    if (id === "csv-json-converter")
        return {
            csvDirection: format === "json" ? "json-csv" : "csv-json",
            csvDelimiter: format === "tsv" ? "\t" : ",",
        };
    if (id === "markup") return { markupLanguage: ["xml", "svg"].includes(format) ? "XML" : "HTML" };
    if (id === "code") return { codeLanguage: format.toUpperCase() };
    return {};
}

// Match additional catalog inputs without opening the file or sniffing its contents.
function matchCatalogFile(file, shareLimit, catalog) {
    const result = matchFile(file, shareLimit);
    const { matches, general, format } = result;
    if (!file.size || file.size > 150 * MB) return result;
    const mime = file.type.toLowerCase().split(";")[0].trim();
    const ext = file.name.includes(".") ? file.name.split(".").pop().toLowerCase() : "";
    const media = /^(audio|video|image)\//.test(mime)
        ? mime.split("/")[0]
        : /^(mp3|wav|ogg|flac|m4a|aac|opus|weba)$/.test(ext)
          ? "audio"
          : /^(mp4|m4v|webm|mov|ogv|avi|mkv)$/.test(ext)
            ? "video"
            : /^(png|jpg|jpeg|webp|gif|svg|avif|bmp)$/.test(ext)
              ? "image"
              : "";
    const plain = matches.includes("text-counter");
    for (const tool of catalog) {
        if (!tool.fields) continue;
        if (tool.accept === "") {
            if (tool.id !== "local-batch-rename" || file.size <= 50 * MB) general.push(tool.id);
            continue;
        }
        if (tool.accept) {
            if (media === "image" && file.size > MAX_IMAGE_FILE_BYTES) continue;
            if ((format === "pdf" || mime === "application/pdf") && file.size > MAX_PDF_FILE_BYTES) continue;
            if (
                tool.accept
                    .split(",")
                    .some(
                        (a) =>
                            a === "." + ext ||
                            a === mime ||
                            a === media + "/*" ||
                            (a === ".jpg" && mime === "image/jpeg") ||
                            (a === ".svg" && mime === "image/svg+xml") ||
                            (media === "image" && a === "." + mime.slice(6)),
                    )
            )
                matches.push(tool.id);
        } else if (plain) {
            const first = tool.fields[0];
            if (typeof first !== "string" || !first.startsWith("@")) continue;
            const label = first.slice(1).split(/[ =]/)[0].toLowerCase();
            if (
                label === "text" ||
                label === format ||
                (label === "markdown" && format === "md") ||
                (label === "yaml" && format === "yml") ||
                (label === "html" && format === "htm")
            )
                matches.push(tool.id);
        }
    }
    return result;
}

module.exports = { matchCatalogFile, matchFile, textOptions, workerTools };
