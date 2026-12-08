function formatJson(input, { compact = false, indent = 2 } = {}) {
    if (typeof input !== "string" || input.trim() === "") {
        throw new Error("Enter JSON to format.");
    }
    if (![2, 4, "\t"].includes(indent)) {
        throw new Error("Choose 2 spaces, 4 spaces, or tabs for indentation.");
    }

    let value;
    try {
        value = JSON.parse(input);
    } catch (error) {
        const positionMatch = /position\s+(\d+)/i.exec(error.message);
        if (positionMatch) {
            const position = Math.min(Number(positionMatch[1]), input.length);
            const precedingText = input.slice(0, position);
            const line = precedingText.split("\n").length;
            const column = position - precedingText.lastIndexOf("\n");
            const detail = error.message.replace(/\s+at position\s+\d+.*$/i, "");
            throw new Error(`Invalid JSON at line ${line}, column ${column}: ${detail}.`);
        }

        const locationMatch = /line\s+(\d+)\s+column\s+(\d+)/i.exec(error.message);
        if (locationMatch) {
            throw new Error(`Invalid JSON at line ${locationMatch[1]}, column ${locationMatch[2]}: ${error.message}`);
        }

        throw new Error(`Invalid JSON: ${error.message}`);
    }

    return compact
        ? JSON.stringify(value)
        : JSON.stringify(value, null, indent);
}

module.exports = { formatJson };
