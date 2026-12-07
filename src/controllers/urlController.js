const generateCode = require("../utils/generateCode");
const getBaseUrl = require("../utils/baseUrl");
const {
    createShortUrl,
    findByShortCode,
    incrementClicks,
    getUrlStats,
    deleteShortUrl,
} = require("../services/urlService");

// POST /shorten
const shortenUrl = async (req, res) => {
    try {
        const { url, customCode, expiry } = req.body;
        if (!url) {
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

        let shortCode;
        if (customCode) {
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
            shortCode = customCode;
        
        } else {
            let exists = true;
            while (exists) {
                shortCode = generateCode();
                const existing = await findByShortCode(shortCode);
                exists = !!existing;
            }
        }
        let expiresAt = null;

        if (expiry) {
            expiresAt = new Date(); 
            expiresAt.setDate(expiresAt.getDate() + Number(expiry));
            }
        const newUrl = await createShortUrl(url, shortCode, expiresAt);

        res.status(201).json({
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

        res.status(500).json({
            message: "Internal Server Error",
        });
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