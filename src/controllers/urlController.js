const generateCode = require("../utils/generateCode");
const getBaseUrl = require("../utils/baseUrl");
const getDatabaseErrorResponse = require("../utils/databaseError");
const {
    createShortUrl,
    findByShortCode,
    incrementClicks,
    getUrlStats,
    deleteShortUrl,
} = require("../services/urlService");

const EXPIRY_DAYS = [1, 7, 30];
const MAX_CODE_ATTEMPTS = 5;

// POST /shorten
const shortenUrl = async (req, res) => {
    try {
        const { url, customCode, expiry } = req.body || {};
        if (typeof url !== "string" || !url.trim()) {
            return res.status(400).json({
                message: "URL is required",
            });
        }
        let parsedUrl;
        try {
            parsedUrl = new URL(url);
        } catch {
            return res.status(400).json({
                message: "Invalid URL",
            });
        }

        if (!["http:", "https:"].includes(parsedUrl.protocol)) {
            return res.status(400).json({
                message: "Only HTTP and HTTPS URLs are supported",
            });
        }

        const hasCustomCode = customCode !== undefined && customCode !== null && customCode !== "";
        if (hasCustomCode) {
            if (typeof customCode !== "string" || !/^[A-Za-z0-9_-]{3,32}$/.test(customCode)) {
                return res.status(400).json({
                    message: "Custom aliases must be 3-32 letters, numbers, hyphens, or underscores",
                });
            }

            const existing = await findByShortCode(customCode);
            if (existing) {
                return res.status(409).json({
                    success: false,
                    message: "Custom alias already exists."
                });
            }
        }

        const expiryDays = expiry === undefined || expiry === null || expiry === ""
            ? null
            : Number(expiry);
        if (expiryDays !== null && !EXPIRY_DAYS.includes(expiryDays)) {
            return res.status(400).json({ message: "Expiry must be 1, 7, or 30 days" });
        }

        const expiresAt = expiryDays === null
            ? null
            : new Date(Date.now() + expiryDays * 24 * 60 * 60 * 1000);

        let newUrl;
        for (let attempt = 0; attempt < MAX_CODE_ATTEMPTS; attempt += 1) {
            const shortCode = hasCustomCode ? customCode : generateCode();
            if (!hasCustomCode && await findByShortCode(shortCode)) {
                continue;
            }

            try {
                newUrl = await createShortUrl(url, shortCode, expiresAt);
                break;
            } catch (err) {
                if (err.code !== "P2002") {
                    throw err;
                }
                if (hasCustomCode) {
                    return res.status(409).json({
                        success: false,
                        message: "Custom alias already exists."
                    });
                }
            }
        }

        if (!newUrl) {
            return res.status(503).json({
                message: "Could not generate a unique short link. Please try again."
            });
        }

        return res.status(201).json({
            success: true,
            message: "Short URL created successfully",
            data: {
                originalUrl: newUrl.originalUrl,
                shortCode: newUrl.shortCode,
                shortUrl: `${getBaseUrl()}/${newUrl.shortCode}`,
            },
        });

    } catch (err) {
        console.error(err);

        const databaseError = getDatabaseErrorResponse(err);
        if (databaseError) {
            return res.status(databaseError.status).json({ message: databaseError.message });
        }
        return res.status(500).json({ message: "Could not create short link" });
    }
};

// GET /:shortCode
const redirectUrl = async (req, res) => {
    try {
        const { shortCode } = req.params;

        const url = await findByShortCode(shortCode);

        if (!url) {
            return res.status(404).json({
                message: "URL not found",
            });
        }

        // 👇 STEP 7 GOES HERE
        if (url.expiresAt && new Date() > new Date(url.expiresAt)) {
            return res.status(410).json({
                success: false,
                message: "This short link has expired.",
            });
        }

        await incrementClicks(shortCode);

        return res.redirect(url.originalUrl);

    } catch (err) {
        console.error(err);

        return res.status(500).json({
            message: "Internal Server Error",
        });
    }
};

const getStats = async (req, res) => {
    try {
        const { shortCode } = req.params;

        const url = await getUrlStats(shortCode);

        if (!url) {
            return res.status(404).json({
                message: "URL not found",
            });
        }

        return res.json(url);

    } catch (err) {
        console.error(err);

        return res.status(500).json({
            message: "Internal Server Error",
        });
    }
};

const deleteUrl = async (req, res) => {
    try {
        const { shortCode } = req.params;

        await deleteShortUrl(shortCode);

        return res.json({
            message: "URL deleted successfully",
        });

    } catch (err) {
        console.error(err);

        return res.status(404).json({
            message: "URL not found",
        });
    }
};
module.exports = {
    shortenUrl,
    redirectUrl,
    getStats,
    deleteUrl,
};