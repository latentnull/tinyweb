function parseTimestampInput(value, unit = "milliseconds") {
    if (typeof value !== "string" || value.trim() === "") {
        throw new Error("Enter a timestamp or date.");
    }
    const input = value.trim();
    if (unit === "iso") {
        const parsed = Date.parse(input);
        if (!Number.isFinite(parsed)) {
            throw new Error("Enter a valid ISO date or time.");
        }
        return parsed;
    }
    if (unit !== "seconds" && unit !== "milliseconds") {
        throw new Error("Choose seconds, milliseconds, or ISO date input.");
    }
    if (!/^[+-]?(?:\d+\.?\d*|\.\d+)$/.test(input)) {
        throw new Error("Enter a numeric epoch timestamp.");
    }
    const numeric = Number(input);
    const timestamp = unit === "seconds" ? numeric * 1000 : numeric;
    if (!Number.isFinite(timestamp) || !Number.isFinite(new Date(timestamp).getTime())) {
        throw new Error("This timestamp is outside the supported date range.");
    }
    return timestamp;
}

function formatRelativeTime(timestamp, now = Date.now()) {
    if (!Number.isFinite(timestamp) || !Number.isFinite(now)) {
        throw new Error("A valid timestamp is required.");
    }
    const seconds = (timestamp - now) / 1000;
    const units = [
        ["year", 31536000],
        ["month", 2592000],
        ["week", 604800],
        ["day", 86400],
        ["hour", 3600],
        ["minute", 60],
        ["second", 1]
    ];
    const [unit, size] = units.find(([, unitSeconds]) => Math.abs(seconds) >= unitSeconds) || units[units.length - 1];
    const formatter = new Intl.RelativeTimeFormat(undefined, { numeric: "auto" });
    return formatter.format(Math.round(seconds / size), unit);
}

function getTimestampFormats(timestamp, now = Date.now()) {
    if (!Number.isFinite(timestamp) || !Number.isFinite(new Date(timestamp).getTime())) {
        throw new Error("This timestamp is outside the supported date range.");
    }
    const date = new Date(timestamp);
    return {
        milliseconds: String(date.getTime()),
        seconds: String(Math.floor(date.getTime() / 1000)),
        iso: date.toISOString(),
        utc: date.toUTCString(),
        local: date.toLocaleString(),
        relative: formatRelativeTime(date.getTime(), now)
    };
}

module.exports = {
    formatRelativeTime,
    getTimestampFormats,
    parseTimestampInput
};
