function getBaseUrl() {
    const vercelBaseUrl = process.env.VERCEL_ENV === "production"
        ? process.env.VERCEL_PROJECT_PRODUCTION_URL || process.env.VERCEL_URL
        : process.env.VERCEL_URL;
    const baseUrl = process.env.BASE_URL || (vercelBaseUrl
        ? `https://${vercelBaseUrl}`
        : `http://localhost:${process.env.PORT || 3000}`);

    return baseUrl.replace(/\/+$/, "");
}

module.exports = getBaseUrl;
