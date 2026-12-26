const { TinyColor, readability } = require("@ctrl/tinycolor");
const preview = (ctx, css, text = "Tinyweb") => {
    let box = document.createElement("div");
    box.style.cssText = "padding:24px;font-size:24px;max-width:100%;overflow-wrap:anywhere;" + css;
    box.textContent = text;
    ctx.show(box);
    return css;
};
module.exports = (group) => {
    const t = group("Design"),
        color = "%Color=#667fee";
    t(
        "Contrast Checker",
        "Test two swatches against WCAG thresholds for normal and large text.",
        ["%Foreground=#ffffff", "%Background=#182134"],
        ([a, b], ctx) => {
            let r = readability(a, b);
            preview(ctx, "color:" + a + ";background:" + b, "Sample text");
            return { ratio: r.toFixed(2), AA: r >= 4.5, AAA: r >= 7, largeAA: r >= 3, largeAAA: r >= 4.5 };
        },
    );
    t(
        "Palette Generator",
        "Build a harmony or tonal scale and copy its hex swatches.",
        [color, ["Palette", "analogous", "triad", "tetrad", "monochromatic", "shades", "tints"]],
        ([c, m], ctx) => {
            let x = new TinyColor(c),
                list = x[m]
                    ? x[m]()
                    : Array.from({ length: 10 }, (_, i) => x.mix(m === "shades" ? "black" : "white", 10 * i));
            return list
                .map((a) => {
                    const s = a.toHexString();
                    preview(ctx, "background:" + s + ";color:" + (a.isDark() ? "white" : "black"), s);
                    return s;
                })
                .join("\n");
        },
    );
    for (const n of ["SVG Viewer", "SVG Optimizer", "SVG Inspector"])
        t(
            n,
            n === "SVG Viewer"
                ? "Render a local vector image and check its dimensions."
                : n === "SVG Optimizer"
                  ? "Remove SVG metadata and comments and export compact markup."
                  : "Review vector dimensions, element counts and potentially active content.",
            ["*SVG=.svg,image/svg+xml"],
            async ([f], ctx) => {
                const src = await f.text(),
                    root = new DOMParser().parseFromString(src, "image/svg+xml").documentElement;
                if (root.localName !== "svg") throw Error("Invalid SVG.");
                if (n === "SVG Optimizer") {
                    root.querySelectorAll("metadata").forEach((x) => x.remove());
                    let clean = new XMLSerializer()
                        .serializeToString(root)
                        .replace(/<!--[\s\S]*?-->/g, "")
                        .replace(/>\s+</g, "><");
                    ctx.save(new Blob([clean], { type: "image/svg+xml" }), "optimized.svg");
                    return clean;
                }
                if (n === "SVG Viewer") {
                    let img = new Image();
                    img.src = URL.createObjectURL(f);
                    ctx.dispose(() => URL.revokeObjectURL(img.src));
                    img.alt = f.name;
                    await img.decode();
                    ctx.show(img);
                }
                return {
                    width: root.getAttribute("width"),
                    height: root.getAttribute("height"),
                    viewBox: root.getAttribute("viewBox"),
                    elements: root.querySelectorAll("*").length,
                    reviewActiveContent: /<(script|foreignObject)|\son\w+=|javascript:|https?:\/\//i.test(
                        src.replace(/xmlns[:\w]*="[^"]*"/g, ""),
                    ),
                };
            },
        );
    t(
        "Border Radius",
        "Set the four corners independently and copy the radius declaration.",
        ["#Top left=8", "#Top right=36", "#Bottom right=8", "#Bottom left=36"],
        (a, ctx) => preview(ctx, "background:#4459a2;border-radius:" + a.join("px ") + "px;"),
    );
    for (const n of ["Type Scale", "Spacing Calculator"])
        t(
            n,
            n === "Type Scale"
                ? "Create a modular type scale in rem from a base size and ratio."
                : "Create spacing tokens in rem with their pixel equivalents.",
            [
                "#Base px=" + (n === "Type Scale" ? 16 : 4),
                "#Root px=16",
                ...(n === "Type Scale" ? ["#Ratio=1.25"] : []),
            ],
            ([v, r, m]) =>
                Array.from({ length: 9 }, (_, i) => {
                    const px = n === "Type Scale" ? v * m ** (i - 2) : v * (i + 1);
                    return (
                        "--" +
                        (m ? "font" : "space") +
                        "-" +
                        (i + 1) +
                        ": " +
                        Number((px / r).toFixed(4)) +
                        "rem; /* " +
                        Number(px.toFixed(2)) +
                        "px */"
                    );
                }).join("\n"),
        );
    const fonts = [
        "Georgia",
        "Arial",
        "Verdana",
        "Courier New",
        "Trebuchet MS",
        "system-ui",
        "serif",
        "monospace",
    ];
    t(
        "Font Pairing",
        "Compare headline and body faces at reading sizes.",
        [
            "Heading=The daily journal",
            "Body=A short story about design and typography.",
            ["Heading font", ...fonts],
            ["Body font", ...fonts.slice(1), "Georgia"],
        ],
        ([a, b, h, p], ctx) =>
            [
                preview(ctx, 'font: bold 32px "' + h + '";', a),
                preview(ctx, 'font: 16px "' + p + '";', b),
            ].join("\n"),
    );
    t(
        "Font",
        "Load a local font and render a custom specimen at any size.",
        ["*Font=.woff,.woff2,.ttf,.otf", "Sample=Aa Bb Cc 0123456789", "#Size=36"],
        async ([f, s, v], ctx) => {
            const font = await new FontFace("sample" + Date.now(), await f.arrayBuffer()).load();
            document.fonts.add(font);
            ctx.dispose(() => document.fonts.delete(font));
            preview(ctx, "font: " + v + "px " + font.family, s);
            return f.name;
        },
    );
    const effects = [
        [
            "Text Shadow Generator",
            "Layer crisp and blurred shadows behind text.",
            (c, v) => "text-shadow: 2px 2px " + c + ", 4px 4px " + v + "px " + c,
        ],
        [
            "Glassmorphism Generator",
            "Preview translucent panels with adjustable backdrop blur.",
            (c, v) => "background:" + c + "55;backdrop-filter:blur(" + v + "px);border:1px solid #fff6",
        ],
        [
            "Neumorphism Generator",
            "Combine paired highlights and shadows on a colored surface.",
            (c, v, m) =>
                "background:" +
                c +
                ";box-shadow:" +
                ["", "-"]
                    .map(
                        (a, i) =>
                            (m === "Pressed" ? "inset " : "") +
                            a +
                            v +
                            "px " +
                            a +
                            v +
                            "px " +
                            2 * v +
                            "px " +
                            (i ? "#fff6" : "#0007"),
                    )
                    .join(","),
        ],
        [
            "Neo-Brutalism Generator",
            "Pair bold outlines with an offset, solid shadow.",
            (c, v) => "border:3px solid white;box-shadow:" + v + "px " + v + "px " + c,
        ],
        [
            "CSS Button Generator",
            "Style a rounded button and copy its hover rule.",
            (c, v, m) =>
                "border:2px solid " +
                c +
                ";background:" +
                (m === "Outline" ? "transparent" : c) +
                ";border-radius:" +
                v +
                "px;color:white",
        ],
        [
            "CSS Blob Generator",
            "Draw an asymmetric CSS shape with an adjustable curve.",
            (c, v) =>
                "background:" +
                c +
                ";width:150px;height:150px;border-radius:" +
                v +
                "% 70% 60% 40% / 50% 35% 65% 50%",
        ],
        [
            "CSS Noise Generator",
            "Generate an inline SVG grain texture with adjustable frequency.",
            (c, v) =>
                "background:" +
                c +
                ' url("data:image/svg+xml,' +
                encodeURIComponent(
                    '<svg xmlns="http://www.w3.org/2000/svg" width="150" height="150"><filter id="n"><feTurbulence type="fractalNoise" baseFrequency="' +
                        v / 100 +
                        '"/></filter><rect width="100%" height="100%" filter="url(#n)"/></svg>',
                ) +
                '")',
        ],
    ];
    for (const [n, d, render] of effects)
        t(
            n,
            d,
            [
                color,
                n === "CSS Blob Generator" || n === "CSS Noise Generator" ? "#Amount (%)=40" : "#Size (px)=8",
                ...(n === "Neumorphism Generator"
                    ? [["Surface", "Raised", "Pressed"]]
                    : n === "CSS Button Generator"
                      ? [["Button", "Solid", "Outline"]]
                      : []),
            ],
            (a, ctx) => {
                let css = render(...a) + ";";
                preview(ctx, css);
                return n === "CSS Button Generator"
                    ? "button { " + css + " }\nbutton:hover { filter:brightness(1.18); }"
                    : css;
            },
        );
    t(
        "Responsive Font Calculator",
        "Derive a fluid clamp rule from two viewport and type sizes.",
        ["#Minimum font px=16", "#Maximum font px=42", "#Small viewport px=320", "#Large viewport px=1440"],
        ([a, b, x, y]) => {
            if (y <= x || b < a) throw Error("Check the size ranges.");
            let m = (b - a) / (y - x);
            return (
                "font-size: clamp(" +
                a +
                "px, " +
                (a - m * x).toFixed(3) +
                "px + " +
                (100 * m).toFixed(4) +
                "vw, " +
                b +
                "px);"
            );
        },
    );
    t(
        "DPI & Print Size",
        "Calculate print dimensions in inches and centimeters at a chosen resolution.",
        ["#Width px=2400", "#Height px=3000", "#DPI=300"],
        ([w, h, d]) => ({ inches: [w / d, h / d], centimeters: [(2.54 * w) / d, (2.54 * h) / d] }),
    );
};
