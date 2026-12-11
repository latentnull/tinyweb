const MAX_IMAGE_FILES = 20;
const MAX_IMAGE_FILE_BYTES = 40 * 1024 * 1024;
const MAX_IMAGE_BATCH_BYTES = 100 * 1024 * 1024;
const MAX_IMAGE_OUTPUT_BATCH_BYTES = 100 * 1024 * 1024;
const MAX_IMAGE_PIXELS = 24_000_000;
const MAX_IMAGE_DIMENSION = 8192;
const CRC_TABLE = Array.from({ length: 256 }, (_, value) => {
    let crc = value;
    for (let bit = 0; bit < 8; bit += 1) {
        crc = (crc >>> 1) ^ ((crc & 1) ? 0xedb88320 : 0);
    }
    return crc >>> 0;
});

const imageFormats = {
    jpeg: { mimeType: "image/jpeg", extension: "jpg", supportsAlpha: false },
    png: { mimeType: "image/png", extension: "png", supportsAlpha: true },
    webp: { mimeType: "image/webp", extension: "webp", supportsAlpha: true }
};

function getImageFormat(format) {
    const normalized = format === "jpg" ? "jpeg" : format;
    const output = imageFormats[normalized];
    if (!output) {
        throw new Error("Choose JPG, PNG, or WebP as the output format.");
    }
    return { ...output, id: normalized };
}

function validateImageFiles(files) {
    const selected = Array.from(files || []);
    if (selected.length === 0) {
        throw new Error("Choose at least one image.");
    }
    if (selected.length > MAX_IMAGE_FILES) {
        throw new Error(`Choose no more than ${MAX_IMAGE_FILES} images at a time.`);
    }
    const batchSize = selected.reduce((total, file) => total + (Number.isFinite(file && file.size) ? file.size : 0), 0);
    if (batchSize > MAX_IMAGE_BATCH_BYTES) {
        throw new Error(`The selected images must total no more than ${formatImageBytes(MAX_IMAGE_BATCH_BYTES)}.`);
    }

    const allowedExtensions = /\.(jpe?g|png|webp)$/i;
    selected.forEach(file => {
        if (!file || (!/^image\/(jpeg|png|webp)$/i.test(file.type || "") && !allowedExtensions.test(file.name || ""))) {
            throw new Error(`${file && file.name ? file.name : "A selected file"} is not a supported JPG, PNG, or WebP image.`);
        }
        if (!Number.isFinite(file.size) || file.size <= 0 || file.size > MAX_IMAGE_FILE_BYTES) {
            throw new Error(`Each image must be larger than 0 bytes and no larger than ${formatImageBytes(MAX_IMAGE_FILE_BYTES)}.`);
        }
    });

    return selected;
}

function formatImageBytes(bytes) {
    if (!Number.isFinite(bytes) || bytes < 0) {
        return "";
    }
    if (bytes < 1024) {
        return `${Math.round(bytes)} B`;
    }
    if (bytes < 1024 * 1024) {
        const kilobytes = bytes / 1024;
        return `${Number.isInteger(kilobytes) ? kilobytes : kilobytes.toFixed(1)} KB`;
    }
    const megabytes = bytes / (1024 * 1024);
    return `${Number.isInteger(megabytes) ? megabytes : megabytes.toFixed(1)} MB`;
}

function validateDimensions(width, height) {
    if (!Number.isInteger(width) || !Number.isInteger(height)
        || width < 1 || height < 1
        || width > MAX_IMAGE_DIMENSION || height > MAX_IMAGE_DIMENSION
        || width * height > MAX_IMAGE_PIXELS) {
        throw new Error(`Image dimensions must be at most ${MAX_IMAGE_DIMENSION}px per side and ${MAX_IMAGE_PIXELS.toLocaleString()} pixels in total.`);
    }
}

function computeResizeDimensions(sourceWidth, sourceHeight, targetWidth, targetHeight, fit = "contain") {
    validateDimensions(sourceWidth, sourceHeight);
    if (!Number.isFinite(targetWidth) || !Number.isFinite(targetHeight)
        || targetWidth < 1 || targetHeight < 1) {
        throw new Error("Enter a width and height greater than zero.");
    }

    const width = Math.round(targetWidth);
    const height = Math.round(targetHeight);
    validateDimensions(width, height);
    if (!["contain", "cover", "stretch"].includes(fit)) {
        throw new Error("Choose contain, cover, or stretch to fit the image.");
    }

    if (fit === "stretch") {
        return {
            canvasWidth: width,
            canvasHeight: height,
            sourceX: 0,
            sourceY: 0,
            sourceWidth,
            sourceHeight,
            destinationX: 0,
            destinationY: 0,
            destinationWidth: width,
            destinationHeight: height
        };
    }

    const sourceRatio = sourceWidth / sourceHeight;
    const targetRatio = width / height;
    if (fit === "contain") {
        const scale = Math.min(width / sourceWidth, height / sourceHeight);
        const destinationWidth = Math.max(1, Math.round(sourceWidth * scale));
        const destinationHeight = Math.max(1, Math.round(sourceHeight * scale));
        return {
            canvasWidth: width,
            canvasHeight: height,
            sourceX: 0,
            sourceY: 0,
            sourceWidth,
            sourceHeight,
            destinationX: Math.floor((width - destinationWidth) / 2),
            destinationY: Math.floor((height - destinationHeight) / 2),
            destinationWidth,
            destinationHeight
        };
    }

    let sourceCropWidth = sourceWidth;
    let sourceCropHeight = sourceHeight;
    if (sourceRatio > targetRatio) {
        sourceCropWidth = sourceHeight * targetRatio;
    } else {
        sourceCropHeight = sourceWidth / targetRatio;
    }
    return {
        canvasWidth: width,
        canvasHeight: height,
        sourceX: (sourceWidth - sourceCropWidth) / 2,
        sourceY: (sourceHeight - sourceCropHeight) / 2,
        sourceWidth: sourceCropWidth,
        sourceHeight: sourceCropHeight,
        destinationX: 0,
        destinationY: 0,
        destinationWidth: width,
        destinationHeight: height
    };
}

function getImageOutputName(fileName, format, suffix = "") {
    const output = getImageFormat(format);
    const baseName = String(fileName || "image")
        .split(/[\\/]/)
        .pop()
        .replace(/\.[^.]*$/, "")
        .replace(/[\u0000-\u001f]/g, "")
        .trim() || "image";
    return `${baseName}${suffix ? `-${suffix}` : ""}.${output.extension}`;
}

function crc32(bytes) {
    let crc = 0xffffffff;
    for (const byte of bytes) {
        crc = (crc >>> 8) ^ CRC_TABLE[(crc ^ byte) & 0xff];
    }
    return (crc ^ 0xffffffff) >>> 0;
}

function createZipHeader(signature, size) {
    const bytes = new Uint8Array(size);
    new DataView(bytes.buffer).setUint32(0, signature, true);
    return bytes;
}

async function createZipBlob(files) {
    if (!Array.isArray(files) || files.length === 0 || files.length > 65535) {
        throw new Error("Choose at least one and no more than 65,535 files to archive.");
    }

    const encoder = new TextEncoder();
    const parts = [];
    const entries = [];
    let offset = 0;
    let totalSize = 0;

    for (const file of files) {
        if (!file || typeof file.name !== "string" || !file.blob || typeof file.blob.arrayBuffer !== "function") {
            throw new Error("Each archive entry must include a file name and Blob.");
        }
        const name = file.name.split(/[\\/]/).pop().replace(/[\u0000-\u001f]/g, "").trim();
        if (!name || name === "." || name === "..") {
            throw new Error("Archive file names must be valid.");
        }
        const nameBytes = encoder.encode(name);
        if (nameBytes.length > 65535) {
            throw new Error("An archive file name is too long.");
        }
        if (!Number.isFinite(file.blob.size) || file.blob.size < 0
            || totalSize + file.blob.size > MAX_IMAGE_OUTPUT_BATCH_BYTES) {
            throw new Error(`The ZIP archive may not exceed ${formatImageBytes(MAX_IMAGE_OUTPUT_BATCH_BYTES)}.`);
        }
        totalSize += file.blob.size;
        const data = new Uint8Array(await file.blob.arrayBuffer());
        const checksum = crc32(data);
        if (data.length > 0xffffffff || offset > 0xffffffff) {
            throw new Error("The generated archive exceeds the ZIP32 size limit.");
        }

        const localHeader = createZipHeader(0x04034b50, 30 + nameBytes.length);
        const localView = new DataView(localHeader.buffer);
        localView.setUint16(4, 20, true);
        localView.setUint16(6, 0x0800, true);
        localView.setUint16(8, 0, true);
        localView.setUint32(14, checksum, true);
        localView.setUint32(18, data.length, true);
        localView.setUint32(22, data.length, true);
        localView.setUint16(26, nameBytes.length, true);
        localHeader.set(nameBytes, 30);
        parts.push(localHeader, data);

        entries.push({ nameBytes, checksum, size: data.length, offset });
        offset += localHeader.length + data.length;
    }

    const centralOffset = offset;
    for (const entry of entries) {
        const header = createZipHeader(0x02014b50, 46 + entry.nameBytes.length);
        const view = new DataView(header.buffer);
        view.setUint16(4, 20, true);
        view.setUint16(6, 20, true);
        view.setUint16(8, 0x0800, true);
        view.setUint16(10, 0, true);
        view.setUint32(16, entry.checksum, true);
        view.setUint32(20, entry.size, true);
        view.setUint32(24, entry.size, true);
        view.setUint16(28, entry.nameBytes.length, true);
        view.setUint32(42, entry.offset, true);
        header.set(entry.nameBytes, 46);
        parts.push(header);
        offset += header.length;
    }

    const centralSize = offset - centralOffset;
    if (offset > 0xffffffff || centralSize > 0xffffffff) {
        throw new Error("The generated archive exceeds the ZIP32 size limit.");
    }
    const end = createZipHeader(0x06054b50, 22);
    const endView = new DataView(end.buffer);
    endView.setUint16(8, entries.length, true);
    endView.setUint16(10, entries.length, true);
    endView.setUint32(12, centralSize, true);
    endView.setUint32(16, centralOffset, true);
    parts.push(end);

    return new Blob(parts, { type: "application/zip" });
}

async function decodeImage(file) {
    if (typeof createImageBitmap === "function") {
        const bitmap = await createImageBitmap(file);
        try {
            validateDimensions(bitmap.width, bitmap.height);
            return {
                image: bitmap,
                width: bitmap.width,
                height: bitmap.height,
                release: () => bitmap.close()
            };
        } catch (error) {
            bitmap.close();
            throw error;
        }
    }

    if (typeof Image === "undefined" || typeof URL === "undefined") {
        throw new Error("This browser cannot decode local images.");
    }
    const objectUrl = URL.createObjectURL(file);
    try {
        const image = await new Promise((resolve, reject) => {
            const element = new Image();
            element.onload = () => resolve(element);
            element.onerror = () => reject(new Error("The selected file could not be decoded as an image."));
            element.src = objectUrl;
        });
        validateDimensions(image.naturalWidth, image.naturalHeight);
        return {
            image,
            width: image.naturalWidth,
            height: image.naturalHeight,
            release: () => URL.revokeObjectURL(objectUrl)
        };
    } catch (error) {
        URL.revokeObjectURL(objectUrl);
        throw error;
    }
}

function canvasToBlob(canvas, mimeType, quality) {
    return new Promise((resolve, reject) => {
        try {
            canvas.toBlob(blob => {
                if (!blob) {
                    reject(new Error("The browser could not encode this image. Try a different format."));
                    return;
                }
                if (blob.type !== mimeType) {
                    reject(new Error(`This browser cannot encode ${mimeType.replace("image/", "").toUpperCase()} images.`));
                    return;
                }
                resolve(blob);
            }, mimeType, quality);
        } catch (error) {
            reject(new Error(`Image encoding failed: ${error.message}`));
        }
    });
}

async function processImageFile(file, {
    format = "webp",
    quality = 0.82,
    maxBytes = 0,
    width,
    height,
    fit = "contain",
    background = "#ffffff"
} = {}) {
    const output = getImageFormat(format);
    validateImageFiles([file]);
    if (!Number.isFinite(quality) || quality < 0.1 || quality > 1) {
        throw new Error("Image quality must be between 10% and 100%.");
    }
    if (!Number.isFinite(maxBytes) || maxBytes < 0) {
        throw new Error("Target file size cannot be negative.");
    }

    const decoded = await decodeImage(file);
    try {
        const dimensions = width === undefined && height === undefined
            ? computeResizeDimensions(decoded.width, decoded.height, decoded.width, decoded.height, "stretch")
            : computeResizeDimensions(decoded.width, decoded.height, width, height, fit);
        const canvas = document.createElement("canvas");
        canvas.width = dimensions.canvasWidth;
        canvas.height = dimensions.canvasHeight;
        const context = canvas.getContext("2d", { alpha: output.supportsAlpha });
        if (!context) {
            throw new Error("Canvas image processing is unavailable in this browser.");
        }
        if (!output.supportsAlpha) {
            context.fillStyle = /^#[\da-f]{6}$/i.test(background) ? background : "#ffffff";
            context.fillRect(0, 0, canvas.width, canvas.height);
        }
        context.drawImage(
            decoded.image,
            dimensions.sourceX,
            dimensions.sourceY,
            dimensions.sourceWidth,
            dimensions.sourceHeight,
            dimensions.destinationX,
            dimensions.destinationY,
            dimensions.destinationWidth,
            dimensions.destinationHeight
        );

        let actualQuality = quality;
        let blob = await canvasToBlob(canvas, output.mimeType, actualQuality);
        if (maxBytes > 0 && blob.size > maxBytes && output.id !== "png") {
            let low = 0.1;
            let high = quality;
            let bestBlob = null;
            let bestQuality = low;
            for (let attempt = 0; attempt < 8; attempt += 1) {
                const candidateQuality = (low + high) / 2;
                const candidateBlob = await canvasToBlob(canvas, output.mimeType, candidateQuality);
                if (candidateBlob.size <= maxBytes) {
                    bestBlob = candidateBlob;
                    bestQuality = candidateQuality;
                    low = candidateQuality;
                } else {
                    high = candidateQuality;
                }
            }
            if (bestBlob) {
                blob = bestBlob;
                actualQuality = bestQuality;
            } else {
                blob = await canvasToBlob(canvas, output.mimeType, 0.1);
                actualQuality = 0.1;
            }
        }

        return {
            blob,
            width: dimensions.canvasWidth,
            height: dimensions.canvasHeight,
            format: output.id,
            quality: actualQuality,
            targetMet: maxBytes === 0 || blob.size <= maxBytes
        };
    } finally {
        decoded.release();
    }
}

module.exports = {
    MAX_IMAGE_FILE_BYTES,
    MAX_IMAGE_FILES,
    MAX_IMAGE_BATCH_BYTES,
    MAX_IMAGE_OUTPUT_BATCH_BYTES,
    MAX_IMAGE_PIXELS,
    computeResizeDimensions,
    createZipBlob,
    crc32,
    formatImageBytes,
    getImageFormat,
    getImageOutputName,
    processImageFile,
    validateImageFiles
};
