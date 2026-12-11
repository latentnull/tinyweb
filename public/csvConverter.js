function parseCsv(input, delimiter = ",") {
    if (typeof input !== "string" || input.length === 0) {
        throw new Error("Enter CSV data to convert.");
    }
    if (typeof delimiter !== "string" || delimiter.length !== 1 || /["\r\n]/.test(delimiter)) {
        throw new Error("Choose a single valid CSV delimiter.");
    }

    const source = input.charCodeAt(0) === 0xfeff ? input.slice(1) : input;
    if (source.length === 0) {
        throw new Error("Enter CSV data to convert.");
    }

    const rows = [];
    let row = [];
    let field = "";
    let quoted = false;
    let afterQuote = false;

    for (let index = 0; index < source.length; index += 1) {
        const character = source[index];

        if (quoted) {
            if (character === '"') {
                if (source[index + 1] === '"') {
                    field += '"';
                    index += 1;
                } else {
                    quoted = false;
                    afterQuote = true;
                }
            } else {
                field += character;
            }
            continue;
        }

        if (afterQuote && character !== delimiter && character !== "\r" && character !== "\n") {
            throw new Error(`Unexpected character after a quoted field at position ${index + 1}.`);
        }

        if (character === delimiter) {
            row.push(field);
            field = "";
            afterQuote = false;
        } else if (character === "\r" || character === "\n") {
            row.push(field);
            rows.push(row);
            row = [];
            field = "";
            afterQuote = false;
            if (character === "\r" && source[index + 1] === "\n") {
                index += 1;
            }
        } else if (character === '"') {
            if (field.length > 0) {
                throw new Error(`Unexpected quote in an unquoted field at position ${index + 1}.`);
            }
            quoted = true;
        } else {
            field += character;
        }
    }

    if (quoted) {
        throw new Error("CSV contains an unclosed quoted field.");
    }

    if (field.length > 0 || row.length > 0 || afterQuote || !/[\r\n]$/.test(source)) {
        row.push(field);
        rows.push(row);
    }

    return rows;
}

function csvToJson(input, { delimiter = ",", hasHeader = true } = {}) {
    const rows = parseCsv(input, delimiter);
    const width = rows[0].length;
    if (width === 0 || rows.some((row, index) => row.length !== width)) {
        throw new Error("Every CSV row must contain the same number of columns.");
    }

    let headers;
    let records;
    if (hasHeader) {
        headers = rows[0];
        if (headers.some(header => header.trim() === "")) {
            throw new Error("CSV header names cannot be empty.");
        }
        if (new Set(headers).size !== headers.length) {
            throw new Error("CSV header names must be unique.");
        }
        records = rows.slice(1);
    } else {
        headers = Array.from({ length: width }, (_, index) => `column${index + 1}`);
        records = rows;
    }

    return records.map(row => Object.fromEntries(headers.map((header, index) => [header, row[index]])));
}

function normalizeJsonRows(input) {
    let rows = input;
    if (typeof input === "string") {
        try {
            rows = JSON.parse(input);
        } catch (error) {
            throw new Error(`Invalid JSON: ${error.message}`);
        }
    }

    if (!Array.isArray(rows) || rows.length === 0) {
        throw new Error("JSON input must be a non-empty array of objects or arrays.");
    }

    if (rows.some(row => row === null || typeof row !== "object" || Array.isArray(row))) {
        if (!rows.every(Array.isArray)) {
            throw new Error("JSON rows must all be objects or all be arrays.");
        }
        const width = Math.max(...rows.map(row => row.length));
        if (width === 0) {
            throw new Error("JSON arrays must contain at least one column.");
        }
        return {
            headers: Array.from({ length: width }, (_, index) => `column${index + 1}`),
            rows: rows.map(row => Array.from({ length: width }, (_, index) => row[index] ?? ""))
        };
    }

    const headers = [];
    const knownHeaders = new Set();
    rows.forEach(row => {
        Object.keys(row).forEach(header => {
            if (!knownHeaders.has(header)) {
                knownHeaders.add(header);
                headers.push(header);
            }
        });
    });
    if (headers.length === 0) {
        throw new Error("JSON objects must contain at least one column.");
    }

    return {
        headers,
        rows: rows.map(row => headers.map(header => row[header] ?? ""))
    };
}

function escapeCsvField(value, delimiter) {
    let text;
    if (value === null || value === undefined) {
        text = "";
    } else if (typeof value === "object") {
        text = JSON.stringify(value);
    } else {
        text = String(value);
    }

    if (text.includes('"') || text.includes(delimiter) || /[\r\n]/.test(text)) {
        return `"${text.replace(/"/g, '""')}"`;
    }
    return text;
}

function jsonToCsv(input, { delimiter = ",", includeHeader = true } = {}) {
    if (typeof delimiter !== "string" || delimiter.length !== 1 || /["\r\n]/.test(delimiter)) {
        throw new Error("Choose a single valid CSV delimiter.");
    }

    const { headers, rows } = normalizeJsonRows(input);
    const records = includeHeader ? [headers, ...rows] : rows;
    return records.map(row => row.map(value => escapeCsvField(value, delimiter)).join(delimiter)).join("\r\n");
}

module.exports = {
    csvToJson,
    jsonToCsv,
    parseCsv
};
