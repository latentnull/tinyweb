const assert = require("node:assert/strict");
const test = require("node:test");
const {
    buildQrPayload,
    createQrSvg
} = require("../public/qrTools.js");

test("QR payload presets escape Wi-Fi and vCard fields safely", () => {
    assert.equal(buildQrPayload({ type: "text", text: " https://example.test " }), "https://example.test");
    assert.equal(
        buildQrPayload({ type: "wifi", wifiSsid: "Office;Net", wifiPassword: "a:b", wifiHidden: true }),
        "WIFI:T:WPA;S:Office\\;Net;P:a\\:b;H:true;;"
    );
    assert.equal(buildQrPayload({ type: "wifi", wifiSsid: "Cafe", wifiSecurity: "nopass" }), "WIFI:T:nopass;S:Cafe;H:false;;");
    const vcard = buildQrPayload({ type: "vcard", vcardName: "Ada Lovelace", vcardPhone: "+1, 555", vcardEmail: "ada@example.test" });
    assert.match(vcard, /N:Lovelace;Ada;;;/);
    assert.match(vcard, /TEL;TYPE=CELL:\+1\\, 555/);
    assert.match(vcard, /EMAIL:ada@example\.test/);
    assert.throws(() => buildQrPayload({ type: "wifi" }), /network name/);
    assert.throws(() => buildQrPayload({ type: "vcard" }), /contact name/);
});

test("QR SVG output uses a quiet zone and validates its options", () => {
    const svg = createQrSvg([[true, false], [false, true]], { size: 256, dark: "#123456", light: "#abcdef" });
    assert.match(svg, /width="256" height="256" viewBox="0 0 10 10"/);
    assert.match(svg, /fill="#abcdef"/);
    assert.match(svg, /fill="#123456"/);
    assert.throws(() => createQrSvg([[true]], { size: 32 }), /between 64 and 2048/);
    assert.throws(() => createQrSvg([[true, false]], {}), /square QR matrix/);
    assert.throws(() => createQrSvg([[true]], { dark: "red" }), /six-digit HEX/);
});
