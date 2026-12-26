const { base64urlnopad: url, base64, hex, utf8, base32nopad } = require("@scure/base");
const random = (n) => {
    if (!Number.isInteger(n) || n < 1 || n > 65536) throw Error("Use 1 to 65536 bytes.");
    return crypto.getRandomValues(new Uint8Array(n));
};
function pick(pool, n) {
    if (!Number.isInteger(n) || n < 1 || n > 4096 || !pool.length)
        throw Error("Provide an alphabet and a length from 1 to 4096.");
    const out = [],
        limit = 2 ** 32 - (2 ** 32 % pool.length);
    while (out.length < n) {
        for (let v of crypto.getRandomValues(new Uint32Array(n - out.length)))
            if (v < limit) out.push(pool[v % pool.length]);
    }
    return out;
}
async function crypt(bytes, password, lock) {
    if (!password) throw Error("Enter a password.");
    const salt = lock ? random(16) : bytes.slice(0, 16),
        iv = lock ? random(12) : bytes.slice(16, 28);
    const material = await crypto.subtle.importKey("raw", utf8.decode(password), "PBKDF2", false, [
        "deriveKey",
    ]);
    const key = await crypto.subtle.deriveKey(
        { name: "PBKDF2", salt, iterations: 600000, hash: "SHA-256" },
        material,
        { name: "AES-GCM", length: 256 },
        false,
        ["encrypt", "decrypt"],
    );
    if (lock) {
        const result = new Uint8Array(bytes.length + 44);
        result.set(salt);
        result.set(iv, 16);
        result.set(new Uint8Array(await crypto.subtle.encrypt({ name: "AES-GCM", iv }, key, bytes)), 28);
        return result;
    }
    try {
        return new Uint8Array(await crypto.subtle.decrypt({ name: "AES-GCM", iv }, key, bytes.slice(28)));
    } catch {
        throw Error("Incorrect password or damaged data.");
    }
}
async function sign(bytes, key, hash = "SHA-256") {
    return new Uint8Array(
        await crypto.subtle.sign(
            "HMAC",
            await crypto.subtle.importKey("raw", key, { name: "HMAC", hash }, false, ["sign"]),
            bytes,
        ),
    );
}
async function totp(s) {
    let u = s.startsWith("otpauth://") ? new URL(s) : null,
        secret = u ? u.searchParams.get("secret") : s,
        digits = Number(u?.searchParams.get("digits") || 6),
        period = Number(u?.searchParams.get("period") || 30);
    if (!secret || ![6, 8].includes(digits) || !(period > 0)) throw Error("Check your TOTP settings.");
    let seconds = Math.floor(Date.now() / 1000),
        buf = new DataView(new ArrayBuffer(8));
    buf.setBigUint64(0, BigInt(Math.floor(seconds / period)));
    let mac = await sign(
        buf.buffer,
        base32nopad.decode(secret.toUpperCase().replace(/[\s=]/g, "")),
        (u?.searchParams.get("algorithm") || "SHA1").toUpperCase().replace(/^SHA(\d)/, "SHA-$1"),
    );
    return (
        String((new DataView(mac.buffer).getUint32(mac.at(-1) & 15) & 0x7fffffff) % 10 ** digits).padStart(
            digits,
            "0",
        ) +
        " • " +
        (period - (seconds % period)) +
        "s remaining"
    );
}
function pem(bytes, label) {
    return (
        "-----BEGIN " +
        label +
        "-----\n" +
        base64
            .encode(new Uint8Array(bytes))
            .match(/.{1,64}/g)
            .join("\n") +
        "\n-----END " +
        label +
        "-----"
    );
}
function ssh(jwk) {
    const ed = jwk.kty === "OKP",
        type = ed ? "ssh-ed25519" : "ssh-rsa",
        data = [];
    for (const [i, v] of (ed
        ? [utf8.decode(type), url.decode(jwk.x)]
        : [utf8.decode(type), url.decode(jwk.e), url.decode(jwk.n)]
    ).entries()) {
        const pad = !ed && i && v[0] >= 128,
            len = v.length + Number(pad);
        data.push(0, 0, len >> 8, len & 255);
        if (pad) data.push(0);
        data.push(...v);
    }
    return type + " " + base64.encode(Uint8Array.from(data));
}
module.exports = (group) => {
    const dev = group("Developer"),
        sec = group("Security"),
        file = group("Files");
    const pool = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789";
    dev(
        "Nano ID Generator",
        "Create URL-safe identifiers from a 64-character alphabet.",
        ["#Length=21"],
        ([n]) => pick(pool + "_-", n).join(""),
    );
    dev(
        "Random String Generator",
        "Sample your own alphabet with browser randomness.",
        ["#Length=24", "Alphabet=" + pool],
        ([n, s]) => pick([...new Set(s)], n).join(""),
    );
    dev(
        "Secret Key Generator",
        "Export a fresh 256-bit secret in three encodings.",
        [["Encoding", "Base64URL", "Base64", "Hex"]],
        ([m]) => ({ Base64URL: url, Base64: base64, Hex: hex })[m].encode(random(32)),
    );
    sec(
        "Random Hex Generator",
        "Draw random bytes and display two hex digits per byte.",
        ["#Bytes=32"],
        ([n]) => hex.encode(random(n)),
    );
    sec("Random Base64 Key", "Generate a Base64 secret of a specified byte length.", ["#Bytes=32"], ([n]) =>
        base64.encode(random(n)),
    );
    sec(
        "PIN Generator",
        "Generate a fixed-length numeric code including possible leading zeros.",
        ["#Digits=6"],
        ([n]) => pick("0123456789", n).join(""),
    );
    sec(
        "Passphrase Generator",
        "Combine independently sampled English words using your separator.",
        ["#Words=7", "Separator=-"],
        ([n, s]) => pick(require("@scure/bip39/wordlists/english").wordlist, n).join(s),
    );
    sec(
        "Token Inspector",
        "Review JWT claims and expiration without verifying the signature.",
        ["!JWT"],
        ([s]) => {
            let [h, p] = s.split(".").map((v, i) => (i < 2 ? JSON.parse(utf8.encode(url.decode(v))) : null));
            return {
                header: h,
                claims: p,
                expires: p.exp ? new Date(p.exp * 1000).toISOString() : "unspecified",
                expired: p.exp ? Date.now() >= p.exp * 1000 : null,
            };
        },
    );
    dev(
        "JWT Generator / Signer",
        "Sign JSON claims with an HMAC secret or a private JSON Web Key.",
        [
            '@Claims={"sub":"example"}',
            ["Algorithm", "HS256", "RS256", "PS256", "ES256", "EdDSA"],
            "!Secret or private JWK",
        ],
        async ([s, alg, k]) => {
            if (!k) throw Error("Enter a signing key.");
            const enc = (o) => url.encode(utf8.decode(JSON.stringify(o))),
                body = enc({ alg, typ: "JWT" }) + "." + enc(JSON.parse(s)),
                data = utf8.decode(body);
            const opts = {
                RS256: { name: "RSASSA-PKCS1-v1_5", hash: "SHA-256" },
                PS256: { name: "RSA-PSS", hash: "SHA-256", saltLength: 32 },
                ES256: { name: "ECDSA", namedCurve: "P-256", hash: "SHA-256" },
                EdDSA: { name: "Ed25519" },
            }[alg];
            return (
                body +
                "." +
                url.encode(
                    opts
                        ? new Uint8Array(
                              await crypto.subtle.sign(
                                  opts,
                                  await crypto.subtle.importKey("jwk", JSON.parse(k), opts, false, ["sign"]),
                                  data,
                              ),
                          )
                        : await sign(data, utf8.decode(k)),
                )
            );
        },
    );
    dev(
        "2FA Code Generator (TOTP)",
        "Read a Base32 secret or authenticator URI and refresh its timed code locally.",
        ["!Secret or otpauth URI", "Account name=Account"],
        null,
        {
            mount({ inputs, button, output, cleanup, message, active, block }) {
                let timer;
                const preview = block("benchPreview");
                button("Show setup QR", async () => {
                    const value = inputs[0].value;
                    await totp(value);
                    const code = document.createElement("canvas");
                    const uri = value.startsWith("otpauth://")
                        ? value
                        : "otpauth://totp/" +
                          encodeURIComponent(inputs[1].value) +
                          "?secret=" +
                          encodeURIComponent(value.replace(/\s/g, "").toUpperCase());
                    await require("qrcode").toCanvas(code, uri, { width: 320 });
                    preview.replaceChildren(code);
                    message("This QR contains the secret. Keep it private.");
                });
                inputs[0].oninput = () => preview.replaceChildren();
                cleanup.push(() => clearInterval(timer));
                let write = output();
                button("Start", () => {
                    clearInterval(timer);
                    const update = async () => {
                        try {
                            const v = await totp(inputs[0].value);
                            if (active()) write(v);
                        } catch {
                            clearInterval(timer);
                            write();
                            message("Check your Base32 secret.", true);
                        }
                    };
                    timer = setInterval(update, 1000);
                    update();
                });
                button("Stop", () => {
                    clearInterval(timer);
                    write();
                    preview.replaceChildren();
                });
            },
        },
    );
    for (const name of ["Key Pair Generator", "SSH Key Generator", "RSA Key Generator"])
        dev(
            name,
            name === "SSH Key Generator"
                ? "Create an OpenSSH public key and a PKCS#8 private key for import."
                : name === "RSA Key Generator"
                  ? "Generate RSA signing keys and save separate PEM files."
                  : "Create a signing key pair and inspect the public and private JWK values.",
            [
                [
                    "Algorithm",
                    ...(name === "RSA Key Generator" ? [] : ["Ed25519"]),
                    "RSA",
                    ...(name === "Key Pair Generator" ? ["ECDSA"] : []),
                ],
                ["RSA bits", "3072", "2048", "4096"],
            ],
            async ([m, n], ctx) => {
                const a =
                    m === "RSA"
                        ? {
                              name: "RSASSA-PKCS1-v1_5",
                              modulusLength: +n,
                              publicExponent: new Uint8Array([1, 0, 1]),
                              hash: "SHA-256",
                          }
                        : { name: m, namedCurve: "P-256" };
                const { publicKey, privateKey } = await crypto.subtle.generateKey(a, true, [
                    "sign",
                    "verify",
                ]);
                const pub = await crypto.subtle.exportKey("jwk", publicKey),
                    privatePEM = pem(await crypto.subtle.exportKey("pkcs8", privateKey), "PRIVATE KEY"),
                    publicPEM = pem(await crypto.subtle.exportKey("spki", publicKey), "PUBLIC KEY");
                ctx.save(new Blob([privatePEM + "\n"]), "private.pem");
                ctx.save(new Blob([publicPEM + "\n"]), "public.pem");
                if (m !== "ECDSA") ctx.save(new Blob([ssh(pub) + "\n"]), "key.pub");
                return name === "SSH Key Generator"
                    ? ssh(pub)
                    : name === "RSA Key Generator"
                      ? publicPEM + "\n" + privatePEM
                      : { public: pub, private: await crypto.subtle.exportKey("jwk", privateKey) };
            },
        );
    for (const lock of [true, false]) {
        group("Text")(
            lock ? "Encrypt Text" : "Decrypt Text",
            lock
                ? "Seal a message with AES-GCM and copy the Base64 result."
                : "Read a Tinyweb encrypted message with its original password.",
            [lock ? "@Message" : "@Encrypted Base64", "!Password"],
            async ([s, p]) =>
                lock
                    ? base64.encode(await crypt(utf8.decode(s), p, true))
                    : utf8.encode(await crypt(base64.decode(s.trim()), p, false)),
        );
        file(
            lock ? "Encrypt File" : "Decrypt File",
            lock
                ? "Create a password-protected AES-GCM copy of a local file."
                : "Recover an encrypted Tinyweb file with its password.",
            [lock ? "*File" : "*Encrypted file=.enc", "!Password"],
            async ([f, p], ctx) => {
                let data = await crypt(new Uint8Array(await f.arrayBuffer()), p, lock);
                ctx.save(
                    new Blob([data]),
                    lock ? f.name + ".enc" : f.name.replace(/\.enc$/i, "") || "original",
                );
                return data.length + " bytes ready.";
            },
        );
    }
    dev(
        "Hex Viewer",
        "View a byte range with offsets, hexadecimal and printable ASCII.",
        ["*File", "#Start byte=0", "#Length=512"],
        async ([f, start, n]) => {
            let bytes = new Uint8Array(await f.slice(start, start + Math.min(n, 65536)).arrayBuffer()),
                rows = [];
            for (let i = 0; i < bytes.length; i += 16) {
                let b = bytes.slice(i, i + 16);
                rows.push(
                    (start + i).toString(16).padStart(8, "0") +
                        "  " +
                        hex.encode(b).match(/../g).join(" ").padEnd(48) +
                        String.fromCharCode(...b).replace(/[^ -~]/g, "."),
                );
            }
            return rows.join("\n");
        },
    );
    file(
        "File Inspector",
        "Check byte count, reported type, modification time and the first 32 bytes.",
        ["*File"],
        async ([f]) => ({
            name: f.name,
            bytes: f.size,
            type: f.type,
            modified: new Date(f.lastModified),
            header: hex.encode(new Uint8Array(await f.slice(0, 32).arrayBuffer())),
        }),
    );
    file(
        "File Type Detector",
        "Compare the reported file type with its binary signature.",
        ["*File"],
        async ([f]) => ({
            reported: f.type,
            detected: (await (await import("file-type/core")).fileTypeFromBlob(f)) || "Unknown signature",
        }),
    );
    for (const n of ["File Size Analyzer", "Folder Overview"])
        file(
            n,
            n === "File Size Analyzer"
                ? "Rank selected files by size and calculate their combined storage."
                : "Summarize a directory by extension, file count and bytes.",
            ["+Files"],
            ([list]) => {
                let groups = {};
                for (let f of list) {
                    let k = "." + (f.name.split(".").pop() || "").toLowerCase();
                    groups[k] ??= { files: 0, bytes: 0 };
                    groups[k].files++;
                    groups[k].bytes += f.size;
                }
                return {
                    files: list.length,
                    bytes: list.reduce((a, f) => a + f.size, 0),
                    groups,
                    largest:
                        n === "File Size Analyzer"
                            ? list.sort((a, b) => b.size - a.size).map((f) => [f.name, f.size])
                            : undefined,
                };
            },
            { directory: n === "Folder Overview", accept: n === "Folder Overview" ? null : "" },
        );
    file(
        "Batch Rename",
        "Build numbered filenames and save the renamed copies in one archive.",
        ["+Files", "Pattern={n}-{name}.{ext}", "Main numbering prefix", "#Start=1"],
        async ([files, p, b, start], ctx) => {
            const renamed = files.map(
                (f, i) =>
                    new File(
                        [f],
                        p.replace(
                            /\{(n|name|ext)\}/g,
                            (_, k) =>
                                ({
                                    n: b + (start + i),
                                    name: f.name.replace(/\.[^.]+$/, ""),
                                    ext: f.name.includes(".") ? f.name.split(".").pop() : "",
                                })[k],
                        ),
                    ),
            );
            ctx.save(await require("./archiveTools").pack(renamed), "renamed.zip");
            return renamed.map((f) => f.name).join("\n");
        },
    );
    file(
        "Duplicate File Finder",
        "Group identical files by SHA-256 digest without modifying them.",
        ["+Files"],
        async ([files]) => {
            let groups = {};
            for (let f of files) {
                let digest = hex.encode(
                    new Uint8Array(await crypto.subtle.digest("SHA-256", await f.arrayBuffer())),
                );
                (groups[digest] ??= []).push(f.name);
            }
            return Object.values(groups).filter((g) => g.length > 1);
        },
    );
    file(
        "File Compare",
        "Compare two files byte by byte and report the first difference.",
        ["*First file", "*Second file"],
        async ([a, b]) => {
            let x = new Uint8Array(await a.arrayBuffer()),
                y = new Uint8Array(await b.arrayBuffer()),
                i = x.findIndex((v, i) => y[i] !== v);
            return i >= 0
                ? "Different at byte " + i
                : x.length === y.length
                  ? "Identical bytes"
                  : "Different lengths";
        },
    );
};
