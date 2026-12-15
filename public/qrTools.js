function escapeQrField(value) {
    return String(value || "").replace(/\\/g, "\\\\").replace(/([;,:"])/g, "\\$1");
}

function escapeVCardField(value) {
    return String(value || "")
        .replace(/\\/g, "\\\\")
        .replace(/\r\n?|\n/g, "\\n")
        .replace(/([,;])/g, "\\$1");
}

function buildQrPayload({ type = "text", text = "", wifiSsid = "", wifiPassword = "", wifiSecurity = "WPA", wifiHidden = false, vcardName = "", vcardPhone = "", vcardEmail = "", vcardOrganization = "" } = {}) {
    if (type === "text") {
        const payload = text.trim();
        if (!payload) throw new Error("Enter text or a URL to create a QR code.");
        return payload;
    }
    if (type === "wifi") {
        if (!wifiSsid.trim()) throw new Error("Enter the Wi-Fi network name.");
        if (!["WPA", "WEP", "nopass"].includes(wifiSecurity)) {
            throw new Error("Choose WPA/WPA2, WEP, or an open network.");
        }
        if (wifiSecurity !== "nopass" && !wifiPassword) {
            throw new Error("Enter the Wi-Fi password.");
        }
        const password = wifiSecurity === "nopass" ? "" : `P:${escapeQrField(wifiPassword)};`;
        return `WIFI:T:${wifiSecurity};S:${escapeQrField(wifiSsid)};${password}H:${wifiHidden ? "true" : "false"};;`;
    }
    if (type === "vcard") {
        if (!vcardName.trim()) throw new Error("Enter a contact name.");
        const [givenName, ...familyNames] = vcardName.trim().split(/\s+/);
        const familyName = familyNames.join(" ");
        const lines = [
            "BEGIN:VCARD",
            "VERSION:3.0",
            `N:${escapeVCardField(familyName)};${escapeVCardField(givenName)};;;`,
            `FN:${escapeVCardField(vcardName.trim())}`
        ];
        if (vcardPhone.trim()) lines.push(`TEL;TYPE=CELL:${escapeVCardField(vcardPhone.trim())}`);
        if (vcardEmail.trim()) lines.push(`EMAIL:${escapeVCardField(vcardEmail.trim())}`);
        if (vcardOrganization.trim()) lines.push(`ORG:${escapeVCardField(vcardOrganization.trim())}`);
        lines.push("END:VCARD");
        return lines.join("\r\n");
    }
    throw new Error("Choose text, Wi-Fi, or contact-card content.");
}

function createQrSvg(matrix, { size = 512, dark = "#000000", light = "#ffffff" } = {}) {
    if (!Number.isInteger(size) || size < 64 || size > 2048) {
        throw new Error("QR image size must be between 64 and 2048 pixels.");
    }
    if (!Array.isArray(matrix) || matrix.length === 0 || matrix.some(row => !Array.isArray(row) || row.length !== matrix.length)) {
        throw new Error("A square QR matrix is required to create an SVG.");
    }
    const validColor = /^#[\da-f]{6}$/i;
    if (!validColor.test(dark) || !validColor.test(light)) {
        throw new Error("QR colors must be six-digit HEX values.");
    }

    const quietZone = 4;
    const viewSize = matrix.length + quietZone * 2;
    const path = [];
    for (let row = 0; row < matrix.length; row += 1) {
        for (let column = 0; column < matrix.length; column += 1) {
            if (matrix[row][column]) {
                path.push(`M${column + quietZone},${row + quietZone}h1v1h-1z`);
            }
        }
    }
    return `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 ${viewSize} ${viewSize}" shape-rendering="crispEdges"><rect width="${viewSize}" height="${viewSize}" fill="${light}"/><path d="${path.join("")}" fill="${dark}"/></svg>`;
}

module.exports = {
    buildQrPayload,
    createQrSvg
};
