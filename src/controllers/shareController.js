const { Readable } = require("node:stream");
const { del, get, head } = require("@vercel/blob");
const { handleUpload: handleClientUpload } = require("@vercel/blob/client");
const prisma = require("../prisma");
const { getUserFromRequest } = require("../services/authService");
const getBaseUrl = require("../utils/baseUrl");
const getDatabaseErrorResponse = require("../utils/databaseError");
const {
    CLIP_CODE_PATTERN,
    MAX_GUEST_FILE_BYTES,
    MAX_FILE_BYTES,
    MAX_PASTE_CHARACTERS,
    TOKEN_PATTERN,
    UPLOAD_PATH_PATTERN,
    createClipboardCode,
    createShareToken,
    getExpiryDays,
    sanitizeFileName
} = require("../utils/share");

function respondToDatabaseError(res, err) {
    const databaseError = getDatabaseErrorResponse(err);
    return databaseError
        ? res.status(databaseError.status).json({ message: databaseError.message })
        : null;
}

function toShareResponse(share) {
    return {
        id: share.id,
        kind: share.kind,
        code: share.accessCode || undefined,
        title: share.title,
        fileName: share.fileName,
        contentType: share.contentType,
        sizeBytes: share.sizeBytes,
        createdAt: share.createdAt,
        expiresAt: share.expiresAt,
        shareUrl: `${getBaseUrl()}/?share=${encodeURIComponent(share.token)}`
    };
}

async function createPaste(req, res) {
    const { content, title } = req.body || {};
    const expiryDays = getExpiryDays(req.body?.expiryDays);

    if (typeof content !== "string" || content.length === 0 || content.length > MAX_PASTE_CHARACTERS) {
        return res.status(400).json({
            message: `Paste content must be between 1 and ${MAX_PASTE_CHARACTERS} characters`
        });
    }
    if (req.body?.title !== undefined && (typeof title !== "string" || title.length > 120)) {
        return res.status(400).json({ message: "Title must be 120 characters or fewer" });
    }
    if (!expiryDays) {
        return res.status(400).json({ message: "Expiry must be 1, 7, or 30 days" });
    }

    try {
        const user = await getUserFromRequest(req);
        for (let attempt = 0; attempt < 5; attempt += 1) {
            try {
                const share = await prisma.share.create({
                    data: {
                        token: createShareToken(),
                        accessCode: createClipboardCode(),
                        kind: "PASTE",
                        status: "READY",
                        title: typeof title === "string" && title.trim() ? title.trim() : "Clipboard text",
                        content,
                        expiresAt: new Date(Date.now() + expiryDays * 24 * 60 * 60 * 1000),
                        userId: user?.id || null
                    }
                });

                return res.status(201).json({ share: toShareResponse(share) });
            } catch (err) {
                if (err.code !== "P2002") {
                    throw err;
                }
            }
        }

        return res.status(503).json({ message: "Could not generate a unique share code. Please try again." });
    } catch (err) {
        console.error("Could not create paste share", err);
        const response = respondToDatabaseError(res, err);
        if (response) {
            return response;
        }
        return res.status(500).json({ message: "Could not create paste share" });
    }
}

async function getClipboardByCode(req, res) {
    const code = typeof req.params.code === "string" ? req.params.code.toUpperCase() : "";
    if (!CLIP_CODE_PATTERN.test(code)) {
        return res.status(404).json({ message: "Clipboard not found or expired" });
    }

    try {
        const share = await prisma.share.findUnique({ where: { accessCode: code } });
        if (!share || share.kind !== "PASTE" || share.status !== "READY" || share.expiresAt <= new Date()) {
            return res.status(404).json({ message: "Clipboard not found or expired" });
        }

        return res.json({
            title: share.title,
            content: share.content,
            expiresAt: share.expiresAt
        });
    } catch (err) {
        console.error("Could not load clipboard share", err);
        const response = respondToDatabaseError(res, err);
        if (response) {
            return response;
        }
        return res.status(500).json({ message: "Could not load clipboard share" });
    }
}

async function listShares(req, res) {
    try {
        const oneDayAgo = new Date(Date.now() - 24 * 60 * 60 * 1000);
        await prisma.share.deleteMany({
            where: {
                userId: req.user.id,
                OR: [
                    { status: "PENDING", createdAt: { lt: oneDayAgo } },
                    { status: "READY", expiresAt: { lte: new Date() } }
                ]
            }
        });

        const shares = await prisma.share.findMany({
            where: {
                userId: req.user.id,
                status: "READY"
            },
            orderBy: { createdAt: "desc" },
            take: 50
        });
        return res.json({ shares: shares.map(toShareResponse) });
    } catch (err) {
        console.error("Could not load shares", err);
        const response = respondToDatabaseError(res, err);
        if (response) {
            return response;
        }
        return res.status(500).json({ message: "Could not load shares" });
    }
}

async function handleFileUpload(req, res) {
    const isCompletionEvent = req.body?.type === "blob.upload-completed";
    let user;
    if (req.body?.type === "blob.generate-client-token") {
        try {
            user = await getUserFromRequest(req);
        } catch (err) {
            console.error("Could not verify upload account", err);
            const response = respondToDatabaseError(res, err);
            if (response) {
                return response;
            }
            return res.status(500).json({ message: "Could not verify upload account" });
        }
    }

    try {
        const result = await handleClientUpload({
            body: req.body,
            request: req,
            onBeforeGenerateToken: async (pathname, clientPayload) => {
                if (!UPLOAD_PATH_PATTERN.test(pathname)) {
                    throw new Error("Invalid upload request");
                }

                let uploadDetails;
                try {
                    uploadDetails = JSON.parse(clientPayload || "{}");
                } catch {
                    throw new Error("Invalid upload details");
                }

                const fileName = sanitizeFileName(uploadDetails.fileName);
                const expiryDays = getExpiryDays(uploadDetails.expiryDays);
                if (!expiryDays) {
                    throw new Error("Expiry must be 1, 7, or 30 days");
                }

                const share = await prisma.share.create({
                    data: {
                        token: createShareToken(),
                        kind: "FILE",
                        status: "PENDING",
                        title: fileName,
                        fileName,
                        blobPath: pathname,
                        expiresAt: new Date(Date.now() + expiryDays * 24 * 60 * 60 * 1000),
                        userId: user?.id || null
                    }
                });

                return {
                    maximumSizeInBytes: user ? MAX_FILE_BYTES : MAX_GUEST_FILE_BYTES,
                    addRandomSuffix: false,
                    ttlDays: expiryDays,
                    tokenPayload: JSON.stringify({ shareId: share.id })
                };
            },
            onUploadCompleted: async ({ blob, tokenPayload }) => {
                const payload = JSON.parse(tokenPayload || "{}");
                const share = await prisma.share.findUnique({
                    where: { id: payload.shareId }
                });
                if (!share || share.blobPath !== blob.pathname) {
                    throw new Error("Uploaded file does not match pending share");
                }

                const uploadedBlob = await head(blob.pathname, { access: "private" });
                const maxFileBytes = share.userId ? MAX_FILE_BYTES : MAX_GUEST_FILE_BYTES;
                if (uploadedBlob.size > maxFileBytes) {
                    await del(uploadedBlob.url, { access: "private" });
                    await prisma.share.delete({ where: { id: share.id } });
                    throw new Error("Uploaded file exceeds the allowed size");
                }
                await prisma.share.update({
                    where: { id: share.id },
                    data: {
                        status: "READY",
                        blobPath: uploadedBlob.pathname,
                        blobUrl: uploadedBlob.url,
                        contentType: uploadedBlob.contentType,
                        sizeBytes: uploadedBlob.size
                    }
                });
            }
        });

        return res.json(result);
    } catch (err) {
        console.error("Vercel Blob upload request failed", err);
        const response = respondToDatabaseError(res, err);
        if (response) {
            return response;
        }
        return res.status(isCompletionEvent ? 500 : 400).json({ message: "Could not process file upload" });
    }
}

async function completeFileUpload(req, res) {
    const { pathname } = req.body || {};
    if (typeof pathname !== "string" || !UPLOAD_PATH_PATTERN.test(pathname)) {
        return res.status(400).json({ message: "Invalid uploaded file" });
    }

    try {
        const user = await getUserFromRequest(req);
        const share = await prisma.share.findFirst({
            where: { kind: "FILE", blobPath: pathname }
        });
        if (!share) {
            return res.status(404).json({ message: "Uploaded file not found" });
        }
        if (share.userId && share.userId !== user?.id) {
            return res.status(404).json({ message: "Uploaded file not found" });
        }

        if (share.status !== "READY") {
            const blob = await head(pathname, { access: "private" });
            const maxFileBytes = share.userId ? MAX_FILE_BYTES : MAX_GUEST_FILE_BYTES;
            if (blob.size > maxFileBytes) {
                await del(blob.url, { access: "private" });
                await prisma.share.delete({ where: { id: share.id } });
                return res.status(413).json({
                    message: `File exceeds the ${share.userId ? "100" : "25"} MB limit`
                });
            }

            const updatedShare = await prisma.share.update({
                where: { id: share.id },
                data: {
                    status: "READY",
                    blobPath: blob.pathname,
                    blobUrl: blob.url,
                    contentType: blob.contentType,
                    sizeBytes: blob.size
                }
            });
            return res.status(201).json({ share: toShareResponse(updatedShare) });
        }

        return res.status(200).json({ share: toShareResponse(share) });
    } catch (err) {
        console.error("Could not finalize file share", err);
        const response = respondToDatabaseError(res, err);
        if (response) {
            return response;
        }
        return res.status(500).json({ message: "Could not finalize file share" });
    }
}

async function findActiveShare(token) {
    if (typeof token !== "string" || !TOKEN_PATTERN.test(token)) {
        return null;
    }

    const share = await prisma.share.findUnique({ where: { token } });
    if (!share || share.status !== "READY" || share.expiresAt <= new Date()) {
        return null;
    }
    return share;
}

async function getPublicShare(req, res) {
    try {
        const share = await findActiveShare(req.params.token);
        if (!share) {
            return res.status(404).json({ message: "Share not found or expired" });
        }

        return res.json({
            kind: share.kind,
            title: share.title,
            fileName: share.fileName,
            sizeBytes: share.sizeBytes,
            expiresAt: share.expiresAt,
            content: share.kind === "PASTE" ? share.content : undefined
        });
    } catch (err) {
        console.error("Could not load public share", err);
        const response = respondToDatabaseError(res, err);
        if (response) {
            return response;
        }
        return res.status(500).json({ message: "Could not load shared content" });
    }
}

async function downloadSharedFile(req, res) {
    try {
        const share = await findActiveShare(req.params.token);
        if (!share || share.kind !== "FILE" || !share.blobPath) {
            return res.status(404).json({ message: "File share not found or expired" });
        }

        const blob = await get(share.blobPath, { access: "private" });
        if (!blob || blob.statusCode !== 200) {
            return res.status(404).json({ message: "Shared file not found" });
        }

        const fileName = sanitizeFileName(share.fileName);
        const fallbackName = fileName.replace(/[^\x20-\x7e]|["\\]/g, "_");
        const encodedName = encodeURIComponent(fileName).replace(/[!'()*]/g, char =>
            `%${char.charCodeAt(0).toString(16).toUpperCase()}`
        );
        res.set({
            "Content-Type": "application/octet-stream",
            "Content-Disposition": `attachment; filename="${fallbackName}"; filename*=UTF-8''${encodedName}`,
            "Content-Length": String(blob.blob.size),
            "Cache-Control": "private, no-store",
            "X-Content-Type-Options": "nosniff"
        });

        const stream = Readable.fromWeb(blob.stream);
        stream.on("error", err => {
            console.error("Could not stream shared file", err);
            if (!res.headersSent) {
                res.status(500).end("Could not download file");
            } else {
                res.destroy(err);
            }
        });
        return stream.pipe(res);
    } catch (err) {
        console.error("Could not download shared file", err);
        const response = respondToDatabaseError(res, err);
        if (response) {
            return response;
        }
        return res.status(500).json({ message: "Could not download shared file" });
    }
}

async function deleteShare(req, res) {
    try {
        const share = await prisma.share.findFirst({
            where: { id: req.params.id, userId: req.user.id }
        });
        if (!share) {
            return res.status(404).json({ message: "Share not found" });
        }

        if (share.kind === "FILE" && share.blobUrl && share.expiresAt > new Date()) {
            await del(share.blobUrl, { access: "private" });
        }
        await prisma.share.delete({ where: { id: share.id } });

        return res.status(204).end();
    } catch (err) {
        console.error("Could not delete share", err);
        const response = respondToDatabaseError(res, err);
        if (response) {
            return response;
        }
        return res.status(500).json({ message: "Could not delete share" });
    }
}

module.exports = {
    completeFileUpload,
    createPaste,
    deleteShare,
    downloadSharedFile,
    getClipboardByCode,
    getPublicShare,
    handleFileUpload,
    listShares
};
