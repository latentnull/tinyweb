const { hex, base32, base64, utf8 } = require("@scure/base");
const slug = (s) =>
    s
        .normalize("NFKD")
        .toLowerCase()
        .replace(/\p{M}/gu, "")
        .replace(/[^\p{L}\p{N}]+/gu, "-")
        .replace(/^-|-$/g, "");
const mode = ["Direction", "Encode", "Decode"];
function reference(t, name, desc, data) {
    t(name, desc, ["Search (* for all)=*"], ([q]) =>
        Object.entries(data)
            .filter((a) => q === "*" || a.join(" ").toLowerCase().includes(q.toLowerCase()))
            .map((a) => a.join(" — "))
            .join("\n"),
    );
}
function decode(s) {
    const e = document.createElement("textarea");
    e.innerHTML = s.replaceAll("<", "&lt;");
    return e.value;
}
const code = (c) => c.codePointAt(0).toString(16).toUpperCase().padStart(4, "0");
module.exports = (group) => {
    const t = group("Developer");
    t(
        "HTML Entity Encoder",
        "Protect special characters in HTML or restore the original text.",
        ["@Source", mode],
        ([s, d]) => (d === "Decode" ? decode(s) : s.replace(/[&<>"']/g, (c) => "&#" + c.charCodeAt(0) + ";")),
    );
    t("URL Parser", "Separate URL components and preserve repeated query parameters.", ["URL"], ([s]) => {
        const { protocol, hostname, port, pathname, searchParams, hash } = new URL(s);
        return { protocol, hostname, port, pathname, parameters: [...searchParams], hash };
    });
    t("Slug Generator", "Turn a title into a lowercase, hyphenated path segment.", ["Title"], ([s]) =>
        slug(s),
    );
    t(
        "Color Picker",
        "Select a swatch and copy its RGB, HSV, HSL and OKLCH values.",
        ["%Color=#4080ff"],
        ([s]) => {
            const c = new (require("colorjs.io").default)(s);
            return [s, ...["srgb", "hsl", "hsv", "oklch"].map((m) => c.to(m).toString())].join("\n");
        },
    );
    for (const name of ["URL Cleaner", "UTM Cleaner"])
        t(
            name,
            name === "URL Cleaner"
                ? "Remove campaign tags and common advertising click identifiers."
                : "Clear campaign parameters while keeping other query values and fragments.",
            ["URL"],
            ([s]) => {
                let u = new URL(s);
                for (let k of [...u.searchParams.keys()])
                    if (
                        /^utm_/i.test(k) ||
                        (name === "URL Cleaner" &&
                            /^(fbclid|gclid|msclkid|dclid|mc_cid|mc_eid|igshid|ttclid)$/i.test(k))
                    )
                        u.searchParams.delete(k);
                return u.href;
            },
        );
    reference(t, "Regex Patterns", "Find starter expressions for common text formats.", {
        Email: "^[^\\s@]+@[^\\s@]+\\.[^\\s@]+$",
        URL: "https?://[^\\s]+",
        Date: "\\d{4}-\\d{2}-\\d{2}",
        Integer: "^-?\\d+$",
        Color: "^#[\\da-fA-F]{6}$",
        Spaces: "\\s+",
        UUID: "[0-9a-fA-F]{8}(?:-[0-9a-fA-F]{4}){3}-[0-9a-fA-F]{12}",
    });
    t("Base64 Decode", "Read Base64 as UTF-8 or save the original bytes.", ["@Base64"], ([s], ctx) => {
        let bytes = base64.decode(
            s
                .replace(/^data:.*?,/, "")
                .replace(/\s/g, "")
                .replace(/-/g, "+")
                .replace(/_/g, "/")
                .replace(/=+$/, "")
                .replace(/./gs, (c, i, v) =>
                    i === v.length - 1 ? c + "=".repeat((4 - (v.length % 4)) % 4) : c,
                ),
        );
        ctx.save(new Blob([bytes]), "decoded.bin");
        return utf8.encode(bytes);
    });
    t(
        "URL Decoder",
        "Restore percent-encoded characters in URLs or form fields.",
        ["@Encoded value", "?Treat + as space"],
        ([s, b]) => decodeURIComponent(b ? s.replace(/\+/g, " ") : s),
    );
    t("HTML Decode", "Read named and numeric HTML entities as plain text.", ["@Entities"], ([s]) =>
        decode(s),
    );
    t("SQL Minifier", "Collapse SQL whitespace outside quoted strings and identifiers.", ["@SQL"], ([s]) =>
        s
            .replace(/'(?:''|[^'])*'|"(?:""|[^"])*"|\x60[^\x60]*\x60|--[^\n]*|\/\*[\s\S]*?\*\/|\s+/g, (m) =>
                /^(\s|--|\/\*)/.test(m) ? " " : m,
            )
            .trim(),
    );
    t("XML Validator", "Check XML syntax and locate parser errors.", ["@XML"], ([s]) => {
        let x = new DOMParser().parseFromString(s, "application/xml");
        return (
            x.querySelector("parsererror")?.textContent ||
            "Valid XML. Root element " + x.documentElement.nodeName
        );
    });
    t(
        "Cron Expression Helper",
        "Translate a cron schedule and list five upcoming runs in UTC.",
        ["Expression=0 9 * * 1-5"],
        ([s]) => {
            let exp = require("cron-parser").CronExpressionParser.parse(s, { tz: "UTC" });
            return [require("cronstrue").toString(s), ...exp.take(5).map((d) => d.toISOString())].join("\n");
        },
    );
    reference(
        t,
        "HTTP Status Codes",
        "Look up HTTP response codes by number or reason phrase.",
        Object.fromEntries(
            Object.entries(require("http-status-codes").StatusCodes)
                .filter(([, v]) => typeof v === "number")
                .map(([, v]) => [v, require("http-status-codes").getReasonPhrase(v)]),
        ),
    );
    t(
        "MIME Type Lookup",
        "Find media types by extension or extensions by media type.",
        ["Extension or MIME type"],
        ([q]) =>
            Object.entries(require("mime-db"))
                .filter(([k, v]) => k === q || v.extensions?.includes(q.toLowerCase().replace(/^\./, "")))
                .map(([k, v]) => [k, v.extensions]),
    );
    t(
        "User-Agent Inspector",
        "Identify the browser, system, engine and device in a user agent.",
        ["User agent=current"],
        ([s]) => require("ua-parser-js")(s === "current" ? navigator.userAgent : s),
    );
    t(
        "Browser Info",
        "Review viewport dimensions, languages and supported browser APIs.",
        [["Details", "Current browser"]],
        () => ({
            agent: navigator.userAgent,
            languages: navigator.languages,
            screen: [screen.width, screen.height],
            viewport: [innerWidth, innerHeight],
            pixelRatio: devicePixelRatio,
            features: [
                "WebSocket",
                "Worker",
                "OffscreenCanvas",
                "AudioContext",
                "MediaRecorder",
                "WebAssembly",
            ].filter((k) => k in window),
        }),
    );
    t(
        "Keyboard Inspector",
        "Focus the test field and press a key to see its code and modifiers.",
        ["Press a key here"],
        null,
        {
            mount({ inputs, output }) {
                const write = output();
                inputs[0].onkeydown = (e) =>
                    write(
                        JSON.stringify(
                            Object.fromEntries(
                                [
                                    "code",
                                    "key",
                                    "location",
                                    "shiftKey",
                                    "altKey",
                                    "ctrlKey",
                                    "metaKey",
                                    "repeat",
                                ].map((k) => [k, e[k]]),
                            ),
                            null,
                            2,
                        ),
                    );
            },
        },
    );
    for (const [name, b] of [
        ["Hex Encoder", 16],
        ["Hex Decoder", 16],
        ["Binary Converter", 2],
        ["ASCII Converter", 10],
        ["Octal Converter", 8],
    ])
        t(
            name,
            name === "Hex Decoder"
                ? "Read hexadecimal byte pairs as UTF-8 text."
                : "Convert UTF-8 text and base-" + b + " byte sequences in either direction.",
            ["@Input", name === "Hex Decoder" ? ["Direction", "Decode", "Encode"] : mode],
            ([s, d]) => {
                if (d === "Encode")
                    return Array.from(utf8.decode(s), (v) =>
                        v.toString(b).padStart(b === 2 ? 8 : b === 16 ? 2 : 1, "0"),
                    ).join(" ");
                if (b === 16) return utf8.encode(hex.decode(s.replace(/0x|[\s,]/gi, "")));
                let parts = b === 2 && !/\s/.test(s) ? s.match(/.{1,8}/g) : s.trim().split(/[\s,]+/);
                return utf8.encode(
                    Uint8Array.from(parts, (p) => {
                        let v = parseInt(p, b);
                        if (
                            !Number.isInteger(v) ||
                            v > 255 ||
                            v < 0 ||
                            [...p].some((c) => isNaN(parseInt(c, b)))
                        )
                            throw Error("Invalid byte " + p);
                        return v;
                    }),
                );
            },
        );
    t(
        "Unicode Converter",
        "Write UTF-16 escape sequences or read them back into characters.",
        ["@Input", mode],
        ([s, d]) =>
            d === "Encode"
                ? s
                      .split("")
                      .map((c) => "\\u" + code(c))
                      .join("")
                : s.replace(/\\u([\da-f]{4})/gi, (_, h) => String.fromCharCode(parseInt(h, 16))),
    );
    t(
        "Code Point Converter",
        "Translate characters to U+ notation and back, including emoji.",
        ["@Input", mode],
        ([s, d]) =>
            d === "Encode"
                ? [...s].map((c) => "U+" + code(c)).join(" ")
                : s
                      .trim()
                      .split(/\s+/)
                      .map((c) => String.fromCodePoint(parseInt(c.replace(/^U\+/i, ""), 16)))
                      .join(""),
    );
    t(
        "Base32 Encoder",
        "Encode text with the RFC 4648 alphabet or read Base32.",
        ["@Input", mode],
        ([s, d]) =>
            d === "Encode" ? base32.encode(utf8.decode(s)) : utf8.encode(base32.decode(s.toUpperCase())),
    );
    t("Rot13", "Shift Latin letters by thirteen places while keeping case.", ["@Text"], ([s]) =>
        s.replace(/[a-z]/gi, (c) => String.fromCharCode(c.charCodeAt(0) + (/[a-m]/i.test(c) ? 13 : -13))),
    );
    const morse = Object.fromEntries(
        [..."ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789 "].map((c, i) => [
            c,
            ".- -... -.-. -.. . ..-. --. .... .. .--- -.- .-.. -- .- --- .--. --.- .-. ... - ..- ...- .-- -..- -.-- --.. ----- .---- ..--- ...-- ....- ..... -.... --... ---.. ----. /".split(
                " ",
            )[i],
        ]),
    );
    t(
        "Morse Code",
        "Translate letters and digits using slashes between Morse words.",
        ["@Input", mode],
        ([s, d]) =>
            d === "Encode"
                ? [...s.toUpperCase()].map((c) => morse[c] || "?").join(" ")
                : s
                      .split(/\s+/)
                      .map((v) => Object.keys(morse).find((k) => morse[k] === v) || "?")
                      .join(""),
    );
    t(
        "Unicode Inspector",
        "Inspect Unicode values and UTF-8 bytes character by character.",
        ["@Text"],
        ([s]) =>
            [...s].map((c) => [
                c,
                "U+" + code(c),
                hex.encode(utf8.decode(c)),
                c.split("").map(code),
                /\p{L}/u.test(c) ? "letter" : /\p{N}/u.test(c) ? "number" : "other",
            ]),
    );
    const pairs = (s) =>
        s
            .split(/\r?\n/)
            .filter(Boolean)
            .map((v) => {
                let [k, ...a] = v.split("=");
                return [k.trim(), a.join("=")];
            });
    t(
        "Query String Builder",
        "Build a query string from one key=value pair per line.",
        ["@Parameters"],
        ([s]) => "?" + new URLSearchParams(pairs(s)),
    );
    t(
        "Query String Parser",
        "Read decoded key and value pairs in their original order.",
        ["Query or URL"],
        ([s]) => [...new URLSearchParams(s.split("?").pop().split("#")[0])],
    );
    t(
        "UTM Link Builder",
        "Add source, medium, campaign, term and content to a destination.",
        ["URL", "Source", "Medium", "Campaign", "Term", "Content"],
        ([s, ...a]) => {
            let u = new URL(s);
            a.forEach(
                (v, i) =>
                    v &&
                    u.searchParams.set("utm_" + ["source", "medium", "campaign", "term", "content"][i], v),
            );
            return u.href;
        },
    );
    const request = [
        "URL",
        ["Method", "GET", "POST", "PUT", "PATCH", "DELETE"],
        "@Headers (one name and value per line, separated by an equals sign)",
        "@Body",
    ];
    function options([url, method, h, b]) {
        if (!/^https?:$/.test(new URL(url).protocol)) throw Error("Use HTTP or HTTPS.");
        return {
            method,
            headers: Object.fromEntries(pairs(h)),
            body: method === "GET" ? undefined : b || undefined,
        };
    }
    t(
        "HTTP Client",
        "Send a request to your specified URL without cookies. Browser CORS rules apply.",
        request,
        async (a) => {
            const r = await fetch(a[0], {
                ...options(a),
                credentials: "omit",
                referrerPolicy: "no-referrer",
                signal: AbortSignal.timeout(15000),
            });
            return (
                r.status +
                " " +
                r.statusText +
                "\n" +
                JSON.stringify(Object.fromEntries(r.headers), null, 2) +
                "\n" +
                (await r.text()).slice(0, 500000)
            );
        },
        { action: "Send request", processing: "network", processingLabel: "Contacts your URL" },
    );
    const q = JSON.stringify,
        quote = (s) => "'" + s.replaceAll("'", "'\\''") + "'";
    function snippet(n, a) {
        const { method, headers, body } = options(a),
            url = a[0],
            h = Object.entries(headers).map(([k, v]) => quote(k + ": " + v));
        if (n === "Python")
            return (
                "import requests\n\nresponse = requests.request(" +
                q(method) +
                ", " +
                q(url) +
                ", headers=" +
                q(headers) +
                (body ? ", data=" + q(body) : "") +
                ")\nprint(response.text)"
            );
        if (n === "Go")
            return (
                'package main\n\nimport (\n "net/http"\n "io"\n "os"\n "strings"\n)\n\nfunc main() {\n req, err := http.NewRequest(' +
                q(method) +
                ", " +
                q(url) +
                ", strings.NewReader(" +
                q(body || "") +
                "))\n if err != nil { panic(err) }\n" +
                Object.entries(headers)
                    .map(([k, v]) => " req.Header.Set(" + q(k) + ", " + q(v) + ")\n")
                    .join("") +
                " res, err := http.DefaultClient.Do(req)\n if err != nil { panic(err) }\n defer res.Body.Close()\n io.Copy(os.Stdout, res.Body)\n}"
            );
        if (n === "PHP") {
            const literal = (s) => "'" + s.replaceAll("\\", "\\\\").replaceAll("'", "\\'") + "'";
            return (
                "<?php\n$ch = curl_init(" +
                literal(url) +
                ");\ncurl_setopt($ch, CURLOPT_CUSTOMREQUEST, " +
                literal(method) +
                ");\ncurl_setopt($ch, CURLOPT_HTTPHEADER, [" +
                Object.entries(headers)
                    .map(([k, v]) => literal(k + ": " + v))
                    .join(", ") +
                "]);\n" +
                (body ? "curl_setopt($ch, CURLOPT_POSTFIELDS, " + literal(body) + ");\n" : "") +
                "curl_exec($ch);"
            );
        }
        if (n === "cURL Generator")
            return (
                "curl -X " +
                method +
                " " +
                quote(url) +
                h.map((v) => " -H " + v).join("") +
                (body ? " --data-raw " + quote(body) : "")
            );
        if (n === "HTTPie Command Generator")
            return (
                (body ? "printf %s " + quote(body) + " | " : "") +
                "http " +
                method +
                " " +
                quote(url) +
                " " +
                h.join(" ")
            );
        if (n === "Axios Code Generator")
            return "axios(" + q({ method, url, headers, data: body }, null, 2) + ")";
        return "fetch(" + q(url) + ", " + q(options(a), null, 2) + ")";
    }
    for (let n of [
        "cURL Generator",
        "fetch() Code Generator",
        "Axios Code Generator",
        "HTTPie Command Generator",
    ])
        t(
            n,
            "Prepare a " + n.split(" ")[0] + " request with custom headers and a body without sending it.",
            request,
            (a) => snippet(n, a),
        );
    t(
        "cURL Converter",
        "Translate cURL requests into fetch, Axios, HTTPie, Python, Go or PHP code.",
        [
            "@cURL",
            [
                "Target",
                "fetch() Code Generator",
                "Axios Code Generator",
                "HTTPie Command Generator",
                "Python",
                "Go",
                "PHP",
            ],
        ],
        ([s, n]) => {
            const a = require("shell-quote").parse(s);
            if (a[0] !== "curl") throw Error("Start the command with curl.");
            let m,
                u,
                h = [],
                b;
            for (let i = 1; i < a.length; i++) {
                let v = a[i];
                if (v === "-X" || v === "--request") m = a[++i];
                else if (v === "-H" || v === "--header") h.push(a[++i].replace(/:\s*/, "="));
                else if (["-d", "--data", "--data-raw"].includes(v)) b = a[++i];
                else if (/^https?:/.test(v)) u = v;
                else throw Error("Unsupported argument " + v);
            }
            if (m && !/^[A-Z]+$/.test(m)) throw Error("Check the HTTP method.");
            return snippet(n, [u, m || (b ? "POST" : "GET"), h.join("\n"), b]);
        },
    );

    reference(t, "HTTP Headers Reference", "Find common request and response headers by purpose.", {
        Accept: "Preferred response formats",
        "Content-Type": "Media type of the body",
        "Content-Length": "Body length in bytes",
        Authorization: "Request authentication",
        "Cache-Control": "Storage and revalidation policy",
        Location: "Redirect target",
        ETag: "Resource validator",
        "User-Agent": "Client software",
        "Set-Cookie": "Store a cookie",
        Origin: "Request origin",
        "Access-Control-Allow-Origin": "Origins allowed to read a response",
        Referer: "Previous page",
        "Content-Encoding": "Body compression",
        "Retry-After": "Delay before retrying",
    });
    reference(
        t,
        "Git Command Reference",
        "Look up everyday Git operations, including safe ways to undo a change.",
        {
            "git status": "Review changes",
            "git add -p": "Stage selected changes",
            "git diff --staged": "Review staged lines",
            "git commit": "Commit staged changes",
            "git switch -c name": "Create a branch",
            "git log --oneline": "View history",
            "git restore --staged file": "Unstage a file",
            "git revert HEAD": "Undo the last commit in a new commit",
            "git fetch": "Update remote references",
            "git stash push": "Set changes aside",
            "git stash pop": "Restore saved changes",
            "git pull --ff-only": "Fast-forward local branch",
            "git push": "Publish commits",
        },
    );
    reference(
        t,
        "ASCII Table",
        "Search the 128 ASCII values by character, decimal, hex, octal or bits.",
        Object.fromEntries(
            Array.from({ length: 128 }, (_, i) => [
                i,
                [
                    i < 32
                        ? "NUL SOH STX ETX EOT ENQ ACK BEL BS TAB LF VT FF CR SO SI DLE DC1 DC2 DC3 DC4 NAK SYN ETB CAN EM SUB ESC FS GS RS US".split(
                              " ",
                          )[i]
                        : i === 32
                          ? "Space"
                          : i === 127
                            ? "DEL"
                            : String.fromCharCode(i),
                    "0x" + i.toString(16),
                    "0o" + i.toString(8),
                    i.toString(2).padStart(8, "0"),
                ].join(" "),
            ]),
        ),
    );
    const ignores = {
        Node: "node_modules/\ndist/\n.env",
        Python: "__pycache__/\n*.pyc\n.venv/",
        Go: "*.test\nbin/",
        Rust: "target/",
        Next: ".next/\nout/",
        Editors: ".idea/\n.vscode/",
        OS: ".DS_Store\nThumbs.db",
    };
    t(
        "Gitignore Generator",
        "Combine ignore rules for selected languages, systems and editors.",
        Object.keys(ignores).map((k) => "?" + k + (k === "Node" ? "=1" : "")),
        (a) =>
            Object.values(ignores)
                .filter((v, i) => a[i])
                .join("\n"),
    );
    t(
        "Conventional Commit Builder",
        "Build a commit subject with optional scope and breaking change note.",
        [
            "Summary",
            ["Type", "feat", "fix", "docs", "refactor", "test", "style", "chore"],
            "Scope",
            "Breaking change",
        ],
        ([s, m, c, b]) =>
            m + (c ? "(" + c + ")" : "") + (b ? "!" : "") + ": " + s + (b ? "\n\nBREAKING CHANGE: " + b : ""),
    );
    t(
        "Git Branch Name Generator",
        "Join a ticket and description into a safe branch path.",
        ["Summary", "Ticket", "Prefix=feat"],
        ([s, k, p]) => [slug(p), [k, s].filter(Boolean).map(slug).join("-")].filter(Boolean).join("/"),
    );
    const sv = require("semver");
    t(
        "SemVer Calculator",
        "Bump a version and compare it against a release or npm range.",
        [
            "Version=1.0.0",
            ["Bump", "patch", "minor", "major", "prerelease"],
            "Compare with=1.0.0",
            "Range=^1.0.0",
        ],
        ([s, b, c, r]) => ({
            next: sv.inc(s, b),
            comparison: ["older", "equal", "newer"][sv.compare(s, c) + 1],
            satisfies: sv.satisfies(s, r),
        }),
    );
    t(
        "SemVer Parser",
        "Separate a release into numeric components and optional tags.",
        ["Version=2.0.1-beta+build"],
        ([s]) => {
            let { major, minor, patch, prerelease, build } = new sv.SemVer(s);
            return { major, minor, patch, prerelease, build };
        },
    );
    t(
        "GitHub URL Parser",
        "Extract repository details and construct clone, archive and raw URLs.",
        ["GitHub link"],
        ([s]) => {
            const u = new URL(s),
                [, owner, r, kind, branch = "HEAD", ...rest] = u.pathname.split("/");
            if (u.hostname !== "github.com" || !owner || !r) throw Error("Provide a GitHub repository link.");
            const repo = r.replace(/\.git$/, ""),
                path = rest.join("/"),
                url = "https://github.com/" + owner + "/" + repo;
            return {
                owner,
                repo,
                branch,
                path,
                clone: url + ".git",
                zip: url + "/archive/" + branch + ".zip",
                raw:
                    kind === "blob"
                        ? "https://raw.githubusercontent.com/" +
                          owner +
                          "/" +
                          repo +
                          "/" +
                          branch +
                          "/" +
                          path
                        : undefined,
            };
        },
    );
    t(
        "HTML Minifier",
        "Remove HTML comments and gaps between tags outside whitespace-sensitive blocks.",
        ["@HTML"],
        ([s]) =>
            s.replace(/<(pre|textarea|script|style)\b[^>]*>[\s\S]*?<\/\1>|<!--[\s\S]*?-->|>\s+</gi, (m) =>
                m.startsWith("<!--") ? "" : m.startsWith(">") ? "><" : m,
            ),
    );
    t("CSS Minifier", "Strip CSS comments and tighten spacing around rule delimiters.", ["@CSS"], ([s]) =>
        s
            .replace(
                /"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'|\/\*[\s\S]*?\*\/|\s*([{};,])\s*|\s+/g,
                (m, p) => p || (/^['"]/.test(m) ? m : m.startsWith("/") ? "" : " "),
            )
            .trim(),
    );
    for (const n of ["HTML / CSS / JS Playground", "CSS Playground", "JavaScript Playground"])
        t(
            n,
            "Preview " +
                n.replace(" Playground", "") +
                " in an isolated frame with a fresh document for each run.",
            n === "JavaScript Playground"
                ? ['@JavaScript=console.log("Hello")']
                : [
                      "@HTML=<h1>Preview</h1>",
                      "@CSS=h1 { color: royalblue; }",
                      ...(n === "HTML / CSS / JS Playground" ? ["@JavaScript"] : []),
                  ],
            (a, ctx) => {
                let [html, css, js] = n === "JavaScript Playground" ? ["", "", a[0]] : a;
                const frame = document.createElement("iframe");
                frame.title = "Sandbox preview";
                frame.sandbox = "allow-scripts";
                frame.style.cssText = "background:white;width:100%;height:300px";
                frame.srcdoc =
                    "<meta http-equiv=\"Content-Security-Policy\" content=\"default-src 'none'; style-src 'unsafe-inline'; script-src 'unsafe-inline'; base-uri 'none'; form-action 'none'\"><style>" +
                    css +
                    "</style><body>" +
                    require("dompurify").sanitize(html, { FORBID_TAGS: ["meta", "link", "base", "a"] }) +
                    '<pre id="logs"></pre><script>console.log=(...a)=>document.getElementById("logs").textContent+=a.join(" ")+"\\n";window.onerror=m=>console.log(m)</script><script>' +
                    (js || "").replace(/<\/script/gi, "<\\/script") +
                    "</script>";
                ctx.show(frame);
                return "Preview ready.";
            },
            { action: "Run trusted code" },
        );
    t("Regex Escape", "Make a string safe to use as a literal regex pattern.", ["@String"], ([s]) =>
        s.replace(/[.*+?^$()|[\]\\]/g, "\\$&"),
    );
    for (const name of ["Regex Splitter", "Regex Match Extractor"])
        t(
            name,
            name === "Regex Splitter"
                ? "Separate text using a pattern as the delimiter."
                : "Collect full matches or one capture group per line.",
            [
                "@Sample",
                "Pattern=\\s+",
                "Flags=g",
                ...(name === "Regex Match Extractor" ? ["#Group (0 for full match)=0"] : []),
            ],
            ([text, pattern, flags, g]) =>
                new Promise((resolve, reject) => {
                    let w = new Worker("/tool.worker.js");
                    function done(error, value) {
                        clearTimeout(timer);
                        w.terminate();
                        if (error) reject(Error(error));
                        else resolve(value);
                    }
                    let timer = setTimeout(() => done("Pattern timed out."), 2500);
                    w.onmessage = ({ data }) =>
                        done(
                            data.error,
                            data.value
                                ?.map((s) => {
                                    let m = JSON.parse(s);
                                    return g ? m.groups[g - 1] : m.match;
                                })
                                .join("\n"),
                        );
                    w.postMessage({
                        text,
                        pattern,
                        flags: flags.includes("g") ? flags : flags + "g",
                        test: true,
                        split: name === "Regex Splitter",
                    });
                }),
        );
    const ip = require("ipaddr.js"),
        num = (s) =>
            ip.IPv4.parse(s)
                .toByteArray()
                .reduce((n, b) => 256 * n + b, 0),
        address = (n) => [24, 16, 8, 0].map((i) => (n >>> i) & 255).join(".");
    function network(s) {
        const [addr, b] = ip.IPv4.parseCIDR(s),
            size = 2 ** (32 - b),
            start = Math.floor(num(addr.toString()) / size) * size;
        return { start, b, size };
    }
    t(
        "Subnet / CIDR Calculator",
        "Find the mask, network, broadcast and usable IPv4 range.",
        ["CIDR=192.168.1.5/24"],
        ([s]) => {
            let { start, b, size } = network(s),
                end = start + size - 1;
            return {
                network: address(start),
                broadcast: address(end),
                mask: address(-size),
                first: address(start + (b < 31 ? 1 : 0)),
                last: address(end - (b < 31 ? 1 : 0)),
                size,
            };
        },
    );
    t(
        "Subnet Splitter",
        "List equal IPv4 subnets at a longer prefix length.",
        ["CIDR=192.168.0.0/24", "#New prefix=26"],
        ([s, n]) => {
            let { start, b } = network(s);
            if (!Number.isInteger(n) || n < b || n > 32 || n - b > 14)
                throw Error("Choose a valid prefix with at most 16384 results.");
            return Array.from(
                { length: 2 ** (n - b) },
                (_, i) => address(start + i * 2 ** (32 - n)) + "/" + n,
            ).join("\n");
        },
    );
    t(
        "IP Range to CIDR",
        "Cover an inclusive IPv4 range with aligned CIDR blocks.",
        ["First IPv4", "Last IPv4"],
        ([a, b]) => {
            let i = num(a),
                end = num(b),
                out = [];
            while (i <= end) {
                let size = 1;
                while (i % (size * 2) === 0 && i + size * 2 <= end + 1) size *= 2;
                out.push(address(i) + "/" + (32 - Math.log2(size)));
                i += size;
            }
            return out.join("\n");
        },
    );
    t(
        "IPv6 Calculator",
        "Expand or shorten IPv6 and inspect its prefix and address range.",
        ["IPv6=2001:db8::1/64"],
        ([s]) => {
            let cidr = s.includes("/") ? s : s + "/128",
                [v, n] = ip.IPv6.parseCIDR(cidr);
            return {
                compressed: v.toString(),
                expanded: v.toFixedLengthString(),
                network: ip.IPv6.networkAddressFromCIDR(cidr).toString(),
                prefix: n,
                count: (2n ** BigInt(128 - n)).toString(),
                range: v.range(),
            };
        },
    );
    t(
        "IP Address Converter",
        "Read an IPv4 address as a number, bits, hex or mapped IPv6.",
        ["IPv4"],
        ([s]) => {
            let i = num(s);
            return {
                decimal: i,
                hex: i.toString(16).padStart(8, "0"),
                binary: i.toString(2).padStart(32, "0"),
                mapped: "::ffff:" + address(i),
            };
        },
    );
    t(
        "chmod Calculator",
        "Translate octal permissions and a mask to symbolic access flags.",
        ["Octal mode=755", "Umask=022"],
        ([m, u]) => {
            if (!/^[0-7]{3}$/.test(m) || !/^[0-7]{3}$/.test(u)) throw Error("Use three octal digits.");
            let v = parseInt(m, 8) & ~parseInt(u, 8);
            return {
                mode: v.toString(8).padStart(3, "0"),
                permissions: [..."rwxrwxrwx"].map((c, i) => (v & (256 >> i) ? c : "-")).join(""),
            };
        },
    );
    t(
        "Number Base Converter",
        "Rewrite large signed integers between bases 2 through 36.",
        ["Integer", "#From=10", "#To=16"],
        ([s, b, d]) => {
            if (
                ![b, d].every((v) => Number.isInteger(v) && v >= 2 && v <= 36) ||
                !/^[-+]?[a-z0-9]+$/i.test(s)
            )
                throw Error("Check the integer and bases.");
            let v = 0n;
            for (let c of s.replace(/^[-+]/, "")) {
                let j = parseInt(c, b);
                if (isNaN(j)) throw Error("Invalid digit " + c);
                v = v * BigInt(b) + BigInt(j);
            }
            return (s[0] === "-" ? -v : v).toString(d);
        },
    );
};
