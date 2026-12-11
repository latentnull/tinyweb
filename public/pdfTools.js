const { degrees, PDFDocument } = require("pdf-lib");

const MAX_PDF_FILE_BYTES = 50 * 1024 * 1024;
const MAX_PDF_BATCH_BYTES = 100 * 1024 * 1024;
const MAX_PDF_FILES = 20;

function validatePdfFiles(files) {
    if (!Array.isArray(files) || files.length === 0) {
        throw new Error("Choose at least one PDF file.");
    }
    if (files.length > MAX_PDF_FILES) {
        throw new Error(`Choose no more than ${MAX_PDF_FILES} PDF files at a time.`);
    }

    let totalBytes = 0;
    for (const file of files) {
        if (!file || typeof file.name !== "string" || !file.name.toLowerCase().endsWith(".pdf")) {
            throw new Error("Only PDF files are supported.");
        }
        if (!Number.isFinite(file.size) || file.size <= 0 || file.size > MAX_PDF_FILE_BYTES) {
            throw new Error(`Each PDF must be non-empty and no larger than ${formatPdfBytes(MAX_PDF_FILE_BYTES)}.`);
        }
        totalBytes += file.size;
    }

    if (totalBytes > MAX_PDF_BATCH_BYTES) {
        throw new Error(`Selected PDFs must total no more than ${formatPdfBytes(MAX_PDF_BATCH_BYTES)}.`);
    }
    return files;
}

function formatPdfBytes(bytes) {
    if (!Number.isFinite(bytes) || bytes < 0) {
        return "";
    }
    if (bytes < 1024) {
        return `${Math.round(bytes)} B`;
    }
    if (bytes < 1024 * 1024) {
        return `${(bytes / 1024).toFixed(1)} KB`;
    }
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

async function readPdfFile(file) {
    const header = new Uint8Array(await file.slice(0, 1024).arrayBuffer());
    const signature = new TextDecoder("ascii").decode(header);
    if (!signature.includes("%PDF-")) {
        throw new Error(`"${file.name}" does not contain a valid PDF header.`);
    }
    return new Uint8Array(await file.arrayBuffer());
}

function parsePageRanges(input, pageCount) {
    if (!Number.isInteger(pageCount) || pageCount < 1) {
        throw new Error("The PDF has no readable pages.");
    }
    if (typeof input !== "string" || input.trim() === "") {
        return Array.from({ length: pageCount }, (_, index) => index + 1);
    }

    const pages = [];
    const seen = new Set();
    for (const part of input.split(",")) {
        const match = part.trim().match(/^(\d+)(?:\s*-\s*(\d+))?$/);
        if (!match) {
            throw new Error("Enter page numbers or ranges, for example 1-3, 5.");
        }
        const start = Number(match[1]);
        const end = match[2] ? Number(match[2]) : start;
        if (!Number.isSafeInteger(start) || !Number.isSafeInteger(end) || start < 1 || end < start || end > pageCount) {
            throw new Error(`Page numbers must be between 1 and ${pageCount}.`);
        }

        for (let page = start; page <= end; page += 1) {
            if (!seen.has(page)) {
                pages.push(page);
                seen.add(page);
            }
        }
    }

    if (pages.length === 0) {
        throw new Error("Select at least one page.");
    }
    return pages;
}

function normalizeRotation(rotation) {
    const normalized = ((rotation % 360) + 360) % 360;
    if (![0, 90, 180, 270].includes(normalized)) {
        throw new Error("Page rotation must be a multiple of 90 degrees.");
    }
    return normalized;
}

async function loadPdfDocument(bytes) {
    try {
        const document = await PDFDocument.load(bytes, {
            updateMetadata: false
        });
        if (document.getPageCount() < 1) {
            throw new Error("The PDF has no pages.");
        }
        return document;
    } catch (error) {
        if (error instanceof Error && error.message === "The PDF has no pages.") {
            throw error;
        }
        throw new Error(`Could not read this PDF: ${error.message}`);
    }
}

async function buildPdfFromPages(sources) {
    if (!Array.isArray(sources) || sources.length === 0) {
        throw new Error("Select at least one page to create a PDF.");
    }

    const output = await PDFDocument.create();
    for (const source of sources) {
        const input = await loadPdfDocument(source.bytes);
        const pages = source.pages;
        if (!Array.isArray(pages) || pages.length === 0) {
            continue;
        }

        const pageNumbers = pages.map(page => page.pageNumber);
        if (pageNumbers.some(number => !Number.isInteger(number) || number < 1 || number > input.getPageCount())) {
            throw new Error("A selected page number is outside the PDF.");
        }
        const copiedPages = await output.copyPages(input, pageNumbers.map(number => number - 1));
        copiedPages.forEach((page, index) => {
            const rotation = normalizeRotation(pages[index].rotation || 0);
            if (rotation !== 0) {
                page.setRotation(degrees(normalizeRotation(page.getRotation().angle + rotation)));
            }
            output.addPage(page);
        });
    }

    if (output.getPageCount() === 0) {
        throw new Error("Select at least one page to create a PDF.");
    }
    return output.save();
}

async function extractPdfPages(bytes, pageNumbers, rotations = {}) {
    if (!Array.isArray(pageNumbers) || pageNumbers.length === 0) {
        throw new Error("Select at least one page to extract.");
    }
    return buildPdfFromPages([{
        bytes,
        pages: pageNumbers.map(pageNumber => ({
            pageNumber,
            rotation: rotations[pageNumber] || 0
        }))
    }]);
}

module.exports = {
    MAX_PDF_BATCH_BYTES,
    MAX_PDF_FILE_BYTES,
    MAX_PDF_FILES,
    buildPdfFromPages,
    extractPdfPages,
    formatPdfBytes,
    loadPdfDocument,
    parsePageRanges,
    readPdfFile,
    validatePdfFiles
};
