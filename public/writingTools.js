const { marked } = require("marked");
const Turndown = require("turndown");
const words = (s) => s.match(/[\p{L}\p{N}]+/gu) || [];
function change(s, mode) {
    const parts = words(s.replace(/([a-z])([A-Z])/g, "$1 $2")).map((w) => w.toLowerCase());
    const cap = (w) => w[0].toUpperCase() + w.slice(1);
    switch (mode) {
        case "camel":
            return parts.map((w, i) => (i ? cap(w) : w)).join("");
        case "pascal":
            return parts.map(cap).join("");
        case "constant":
            return parts.join("_").toUpperCase();
        case "upper":
            return s.toUpperCase();
        case "lower":
            return s.toLowerCase();
        case "title":
            return s.toLowerCase().replace(/(^|[^\p{L}\p{N}])\p{L}/gu, (x) => x.toUpperCase());
        case "sentence":
            return s.toLowerCase().replace(/(^|[.!?]\s+)\p{L}/gu, (x) => x.toUpperCase());
        default:
            return parts.join({ snake: "_", kebab: "-", dot: ".", path: "/" }[mode]);
    }
}
function repeat(s, n) {
    const map = new Map(),
        w = words(s.toLowerCase());
    for (let i = 0; i <= w.length - n; i++) {
        const k = w.slice(i, i + n).join(" ");
        map.set(k, (map.get(k) || 0) + 1);
    }
    return [...map]
        .filter(([, v]) => v > 1)
        .sort((a, b) => b[1] - a[1])
        .map(([k, v]) => k + " × " + v)
        .join("\n");
}
const letters = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz";
function fancy(s, style) {
    if (style === "Strike")
        return Array.from(s)
            .map((x) => x + "\u0336")
            .join("");
    if (style === "Plain") return s.normalize("NFKC").replace(/\u0336/g, "");
    const alphabet = {
        Small: "ᴀʙᴄᴅᴇꜰɢʜɪᴊᴋʟᴍɴᴏᴘqʀꜱᴛᴜᴠᴡxʏᴢ".repeat(2),
        Flip: "∀𐐒ƆᗡƎℲפHIſꓘ˥WNOԀΌᴚS⊥∩ΛMX⅄Zɐqɔpǝɟƃɥᴉɾʞlɯuodbɹsʇnʌʍxʎz",
    }[style];
    const out = Array.from(s, (ch) => {
        const i = letters.indexOf(ch);
        if (i < 0) return ch;
        if (alphabet) return Array.from(alphabet)[i] || ch;
        return String.fromCodePoint(
            { Bold: 0x1d400, Italic: 0x1d63c, Script: 0x1d4d0, Bubble: 0x24b6 }[style] + i,
        );
    });
    return (style === "Flip" ? out.reverse() : out).join("");
}
function plainHTML(html) {
    const tpl = document.createElement("template");
    tpl.innerHTML = html;
    tpl.content.querySelectorAll("script,style,iframe,object,img,link").forEach((el) => el.remove());
    return tpl;
}
module.exports = (group) => {
    const t = group("Text"),
        d = group("Developer"),
        social = group("Social");
    const text = (name, description, fn) => t(name, description, ["@Text"], ([s]) => fn(s, s.split(/\r?\n/)));
    const modes = [
        "camel",
        "pascal",
        "snake",
        "kebab",
        "constant",
        "dot",
        "path",
        "lower",
        "upper",
        "title",
        "sentence",
    ];
    [
        "Camel Case",
        "Pascal Case",
        "Snake Case",
        "Kebab Case",
        "Constant Case",
        "Dot Case",
        "Path Case",
        "Lowercase",
        "Uppercase",
        "Title Case",
        "Sentence Case",
    ].forEach((name, i) =>
        d(name, "Rewrite pasted names or phrases in " + modes[i] + " case.", ["@Text"], ([s]) =>
            change(s, modes[i]),
        ),
    );
    d("Whitespace Visualizer", "Reveal tabs, spaces and line endings in a block of code.", ["@Code"], ([s]) =>
        s.replaceAll(" ", "·").replaceAll("\t", "→").replaceAll("\n", "↵\n"),
    );
    t(
        "Case Converter",
        "Change capitalization or convert a phrase to a code identifier.",
        ["@Text", ["Case", ...modes]],
        ([s, m]) => change(s, m),
    );
    t(
        "Sort Lines",
        "Sort lines by text or numeric value in either direction.",
        ["@Lines", ["Order", "Ascending", "Descending"], "?Natural numbers=1"],
        ([s, m, n]) =>
            s
                .split("\n")
                .sort((a, b) => a.localeCompare(b, undefined, { numeric: n }) * (m === "Ascending" ? 1 : -1))
                .join("\n"),
    );
    text("Remove Duplicate Lines", "Keep the first copy of every line in the original order.", (_, l) =>
        [...new Set(l)].join("\n"),
    );
    text(
        "Remove Duplicate Lines (Text)",
        "Remove repeated lines ignoring capitalization and surrounding spaces.",
        (_, l) => [...new Map(l.map((x) => [x.trim().toLowerCase(), x])).values()].join("\n"),
    );
    text(
        "Character Counter",
        "Compare Unicode character count, UTF-8 bytes and length without spaces.",
        (s) => ({
            characters: [...s].length,
            bytes: new TextEncoder().encode(s).length,
            withoutSpaces: [...s.replace(/\s/g, "")].length,
        }),
    );
    t(
        "Reading Time Estimator",
        "Estimate reading duration at your own pace.",
        ["@Text", "#Words per minute=220"],
        ([s, n]) => {
            if (n <= 0) throw Error("Enter a positive pace.");
            return Math.ceil((words(s).length * 60) / n) + " seconds";
        },
    );
    t(
        "Lorem Ipsum Generator",
        "Create sample paragraphs for page layouts.",
        ["#Paragraphs=3", "#Words per paragraph=60"],
        ([n, k]) => {
            const w =
                "Lorem ipsum dolor sit amet consectetur adipiscing elit sed do eiusmod tempor incididunt ut labore et dolore magna aliqua ut enim ad minim veniam quis nostrud exercitation ullamco laboris nisi ut aliquip ex ea commodo consequat duis aute irure dolor in reprehenderit in voluptate velit esse cillum dolore eu fugiat nulla pariatur".split(
                    " ",
                );
            if (![n, k].every((x) => Number.isInteger(x) && x > 0 && x <= 500)) throw Error("Use 1 to 500.");
            return Array.from(
                { length: n },
                (_, i) => Array.from({ length: k }, (_, j) => w[(i * 11 + j) % w.length]).join(" ") + ".",
            ).join("\n\n");
        },
    );
    text("Text Analyzer", "Review word frequency, vocabulary size and average word length.", (s) => {
        const w = words(s.toLowerCase());
        return {
            total: w.length,
            distinct: new Set(w).size,
            meanLength: w.join("").length / (w.length || 1),
            repeats: repeat(s, 1),
        };
    });
    for (const [name, desc, fn] of [
        ["Reverse Lines", "Read the lines from bottom to top.", (l) => l.reverse()],
        ["Remove Empty Lines", "Discard empty and whitespace-only rows.", (l) => l.filter((x) => x.trim())],
        ["Line Numbers", "Prefix every row with its line number.", (l) => l.map((x, i) => i + 1 + ". " + x)],
        [
            "Shuffle Lines",
            "Randomize the order of the pasted list.",
            (l) => {
                for (let i = l.length - 1; i > 0; i--) {
                    const j = Math.floor(Math.random() * (i + 1));
                    [l[i], l[j]] = [l[j], l[i]];
                }
                return l;
            },
        ],
        ["Trim Whitespace", "Trim spaces and tabs on both ends of each line.", (l) => l.map((x) => x.trim())],
    ])
        text(name, desc, (_, l) => fn(l).join("\n"));
    const patterns = [
        ["Extract Urls", "Collect HTTP and HTTPS addresses from text.", /https?:\/\/[^\s<>"']+/gi],
        ["Extract Emails", "List the email addresses found in your text.", /[\w.+-]+@[\w.-]+\.[a-z]{2,}/gi],
        ["Extract Hashtags", "Collect hashtags with Unicode letters and numbers.", /#[\p{L}\p{N}_]+/gu],
        ["Extract Mentions", "List social handles while ignoring email addresses.", /(?<!\w)@[\w.]+/g],
        ["Extract Numbers", "Find signed integers and decimal values.", /[+-]?\d+(?:\.\d+)?/g],
        [
            "Extract Phone Numbers",
            "Find potential phone numbers with spaces, parentheses or dashes.",
            /\+?\d[\d ().-]{5,}\d/g,
        ],
    ];
    for (const [name, desc, re] of patterns) text(name, desc, (s) => (s.match(re) || []).join("\n"));
    text("Duplicate Word Finder", "Find words that appear more than once and count their uses.", (s) =>
        repeat(s, 1),
    );
    t(
        "Repeated Phrase Finder",
        "Rank repeated groups of consecutive words.",
        ["@Text", "#Words in phrase=3"],
        ([s, n]) => {
            if (!Number.isInteger(n) || n < 1 || n > 15) throw Error("Choose 1 to 15 words.");
            return repeat(s, n);
        },
    );
    text("Remove Extra Spaces", "Collapse runs of spaces and tabs without deleting newlines.", (s) =>
        s.replace(/[ \t]+/g, " "),
    );
    text(
        "Strip HTML Tags",
        "Extract text nodes and discard embedded scripts and styles.",
        (s) => plainHTML(s).content.textContent,
    );
    text("Smart Quotes", "Convert straight quotes and apostrophes to typographic punctuation.", (s) =>
        s
            .replace(/(^|\s)"/g, "$1“")
            .replace(/"/g, "”")
            .replace(/(^|\s)'/g, "$1‘")
            .replace(/'/g, "’"),
    );
    text(
        "Sentence Counter",
        "Count sentence segments using the browser’s language rules.",
        (s) =>
            [...new Intl.Segmenter(undefined, { granularity: "sentence" }).segment(s)].filter((x) =>
                x.segment.trim(),
            ).length,
    );
    text(
        "Paragraph Counter",
        "Count paragraphs separated by blank lines.",
        (s) =>
            s
                .trim()
                .split(/\n\s*\n/)
                .filter(Boolean).length,
    );
    text("Line Counter", "Count all lines and those containing text.", (_, l) => ({
        lines: l.length,
        nonempty: l.filter((x) => x.trim()).length,
    }));
    for (const [name, style] of [
        ["Bold Text Generator", "Bold"],
        ["Italic Text Generator", "Italic"],
        ["Cursive Text Generator", "Script"],
        ["Strikethrough Text", "Strike"],
        ["Upside Down Text", "Flip"],
        ["Small Caps Text", "Small"],
        ["Bubble Text", "Bubble"],
        ["Fancy To Plain Text", "Plain"],
    ])
        text(name, "Convert pasted lettering to " + style.toLowerCase() + " Unicode text.", (s) =>
            fancy(s, style),
        );
    t(
        "Fancy Text Generator",
        "Style a caption with copyable Unicode lettering.",
        ["@Text", ["Style", "Bold", "Italic", "Script", "Bubble", "Small", "Flip", "Strike"]],
        ([s, m]) => fancy(s, m),
    );
    t(
        "Text Redactor",
        "Mask common email and phone patterns plus your own terms. Review before sharing.",
        ["@Text", "Additional terms, comma separated"],
        ([s, k]) =>
            k
                .split(",")
                .map((x) => x.trim())
                .filter(Boolean)
                .reduce(
                    (v, x) => v.replaceAll(x, "[redacted]"),
                    s.replace(patterns[1][2], "[email]").replace(patterns[5][2], "[phone]"),
                ),
    );
    const html = (s) =>
        require("dompurify").sanitize(marked.parse(s), {
            USE_PROFILES: { html: true },
            FORBID_TAGS: ["img", "audio", "video", "source", "style", "form"],
            FORBID_ATTR: ["style"],
        });
    for (const [name, desc] of [
        ["Markdown Preview", "Preview headings, links and lists in a sandboxed document."],
        ["Markdown Editor", "Edit Markdown and export rendered HTML."],
        ["Markdown to HTML", "Convert Markdown syntax to sanitized HTML markup."],
    ])
        t(
            name,
            desc,
            ["@Markdown"],
            ([s], ctx) => {
                const el = document.createElement("iframe");
                el.sandbox = "";
                el.title = "Markdown preview";
                el.srcdoc =
                    '<meta http-equiv="Content-Security-Policy" content="default-src &apos;none&apos;">' +
                    html(s);
                ctx.show(el);
                return html(s);
            },
            { action: "Preview", extension: "html" },
        );
    text("HTML to Markdown", "Turn HTML fragments into portable Markdown.", (s) => {
        const div = document.createElement("div");
        div.append(plainHTML(s).content);
        return new Turndown().turndown(div);
    });
    text(
        "Markdown · Text",
        "Read the plain text of a Markdown document.",
        (s) => plainHTML(html(s)).content.textContent,
    );
    text("Markdown Toc", "Build a nested index from Markdown headings.", (s) =>
        marked
            .lexer(s)
            .filter((t) => t.type === "heading")
            .map((t) => "  ".repeat(t.depth - 1) + "- [" + t.text + "](#" + change(t.text, "kebab") + ")")
            .join("\n"),
    );
    text("Markdown Link Extractor", "Extract link targets and image references in Markdown.", (s) => {
        const list = [];
        marked.walkTokens(marked.lexer(s), (token) => {
            if (token.href) list.push(token.href);
        });
        return list.join("\n");
    });
    text(
        "Markdown Formatter",
        "Normalize Markdown lists, headings and wrapping.",
        async (s) =>
            await require("prettier/standalone").format(s, {
                parser: "markdown",
                plugins: [require("prettier/plugins/markdown")],
            }),
    );
    social(
        "Caption Formatter",
        "Prepare captions with clean line endings and optional emoji separators.",
        ["@Caption", "Separator=•"],
        ([s, k]) =>
            s
                .trim()
                .split(/\n\s*\n/)
                .map((x) => x.trim())
                .join("\n" + k + "\n"),
    );
    social(
        "Line Break Formatter",
        "Preserve paragraph gaps on social platforms with invisible spacers.",
        ["@Caption"],
        ([s]) => s.replace(/\n\n/g, "\n\u200b\n"),
    );
    social(
        "Hashtag Formatter",
        "Make unique CamelCase hashtags from comma-separated phrases.",
        ["@Phrases"],
        ([s]) =>
            [
                ...new Set(
                    s
                        .split(/[,\n]/)
                        .filter((x) => x.trim())
                        .map((x) => "#" + change(x, "pascal")),
                ),
            ].join(" "),
    );
    social(
        "Thread Splitter",
        "Split a post into numbered parts with room for the counter.",
        ["@Text", "#Character limit=280"],
        ([s, n]) => {
            if (!Number.isInteger(n) || n < 24) throw Error("Use at least 24 characters.");
            let a = [...s],
                p = [];
            for (let i = 0; i < a.length; i += n - 16) p.push(a.slice(i, i + n - 16).join(""));
            return p.map((x, i) => x + " (" + (i + 1) + "/" + p.length + ")").join("\n\n");
        },
    );
    social(
        "Share Link Generator",
        "Build share URLs for X, email, LinkedIn and Reddit.",
        ["Link", "Message"],
        ([s, m]) => {
            const url = encodeURIComponent(new URL(s).href),
                text = encodeURIComponent(m);
            return [
                "https://twitter.com/intent/tweet?url=" + url + "&text=" + text,
                "https://www.linkedin.com/sharing/share-offsite/?url=" + url,
                "https://www.reddit.com/submit?url=" + url + "&title=" + text,
                "mailto:?body=" + text + "%20" + url,
            ].join("\n");
        },
    );
};
