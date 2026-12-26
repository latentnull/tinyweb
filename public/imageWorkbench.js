const { pack } = require("./archiveTools");
const { GIFEncoder, quantize, applyPalette } = require("gifenc");
const metadata = require("exifr");
function surface(w, h) {
    if (!Number.isFinite(w * h) || w < 1 || h < 1 || w * h > 24e6 || Math.max(w, h) > 16384)
        throw Error("Use positive dimensions up to 24 megapixels and 16,384 pixels per side.");
    const c = document.createElement("canvas");
    c.width = w;
    c.height = h;
    return c.getContext("2d", { willReadFrequently: true });
}
const blob = (g, format = "png", q = 0.9) =>
    new Promise((ok, no) =>
        g.canvas.toBlob((x) => (x ? ok(x) : no(Error("Image export failed."))), "image/" + format, q),
    );
async function decode(f) {
    const url = URL.createObjectURL(f);
    try {
        const img = new Image();
        img.src = url;
        await img.decode();
        const g = surface(img.naturalWidth, img.naturalHeight);
        g.drawImage(img, 0, 0);
        return g;
    } finally {
        URL.revokeObjectURL(url);
    }
}
async function send(g, ctx, format = "png", q = 0.9) {
    ctx.show(g.canvas);
    const file = await blob(g, format, q);
    ctx.save(file, "result." + file.type.split("/")[1]);
    return g.canvas.width + " × " + g.canvas.height + " px · " + file.size + " bytes";
}
function fit(c, w, h, cover = false) {
    const g = surface(w, h),
        scale = Math.max(w / c.width, h / c.height),
        x = c.width * scale,
        y = c.height * scale;
    if (cover) g.drawImage(c, (w - x) / 2, (h - y) / 2, x, y);
    else g.drawImage(c, 0, 0, w, h);
    return g;
}
function orient(c, rotation, mode) {
    const a = (rotation * Math.PI) / 180,
        s = Math.abs(Math.sin(a)),
        k = Math.abs(Math.cos(a));
    const g = surface(Math.round(c.width * k + c.height * s), Math.round(c.height * k + c.width * s));
    g.translate(g.canvas.width / 2, g.canvas.height / 2);
    g.rotate(a);
    g.scale(mode === "Horizontal" ? -1 : 1, mode === "Vertical" ? -1 : 1);
    g.drawImage(c, -c.width / 2, -c.height / 2);
    return g;
}
function crop(c, x, y, w, h) {
    const g = surface(w || c.width - x, h || c.height - y);
    g.drawImage(c, -x, -y);
    return g;
}
function filter(c, fx) {
    const g = surface(c.width, c.height);
    g.filter = fx;
    g.drawImage(c, 0, 0);
    return g;
}
function pixelate(c, n) {
    const { width: w, height: h } = c,
        g = surface(w, h),
        small = fit(c, Math.max(1, w / n), Math.max(1, h / n));
    g.imageSmoothingEnabled = false;
    g.drawImage(small.canvas, 0, 0, w, h);
    return g;
}
function pixels(g, fn) {
    const { width: w, height: h } = g.canvas,
        im = g.getImageData(0, 0, w, h),
        a = im.data;
    for (let i = 0; i < a.length; i += 4) {
        const [r, b, c, alpha = a[i + 3]] = fn(
            a[i],
            a[i + 1],
            a[i + 2],
            0.299 * a[i] + 0.587 * a[i + 1] + 0.114 * a[i + 2],
            i,
            a,
        );
        a[i] = r;
        a[i + 1] = b;
        a[i + 2] = c;
        a[i + 3] = alpha;
    }
    g.putImageData(im, 0, 0);
    return g;
}
const rgb = (h) =>
    h
        .slice(1)
        .match(/../g)
        .map((x) => parseInt(x, 16));
function caption(g, text, size, col, y) {
    g.font = "bold " + size + "px sans-serif";
    g.textAlign = "center";
    g.textBaseline = "middle";
    g.lineWidth = Math.max(1, size / 15);
    g.strokeStyle = "#0009";
    g.fillStyle = col;
    g.strokeText(text, g.canvas.width / 2, y, g.canvas.width * 0.94);
    g.fillText(text, g.canvas.width / 2, y, g.canvas.width * 0.94);
    return g;
}
function frame(g, delay, gif) {
    const { width: w, height: h } = g.canvas,
        rgba = g.getImageData(0, 0, w, h).data,
        palette = quantize(rgba, 256);
    gif.writeFrame(applyPalette(rgba, palette), w, h, { palette, delay });
}
function finish(gif) {
    gif.finish();
    return new Blob([gif.bytes()], { type: "image/gif" });
}
async function icon(g) {
    const png = await blob(g),
        buf = new ArrayBuffer(22),
        view = new DataView(buf);
    for (const [i, v] of [
        [2, 1],
        [4, 1],
        [10, 1],
        [12, 32],
    ])
        view.setUint16(i, v, true);
    view.setUint8(6, g.canvas.width);
    view.setUint8(7, g.canvas.height);
    view.setUint32(14, png.size, true);
    view.setUint32(18, 22, true);
    return new Blob([buf, png], { type: "image/x-icon" });
}
module.exports = (group) => {
    const t = group("Images"),
        social = group("Social"),
        security = group("Security");
    const photo = "*Image=image/*,.jpg,.png,.webp,.avif,.bmp,.gif",
        multi = "+" + photo.slice(1),
        flip = ["Flip", "None", "Horizontal", "Vertical"],
        cropFields = ["#Left=0", "#Top=0", "#Width (0 to edge)=0", "#Height (0 to edge)=0"];
    function edit(name, desc, fields, fn, add = t) {
        add(
            name,
            desc,
            [photo, ...fields],
            async ([f, ...a], ctx) => {
                const g = await decode(f);
                const out = await fn(g, g.canvas, ...a);
                return send(out || g, ctx);
            },
            { action: "Apply" },
        );
    }
    edit(
        "Image Rotator",
        "Rotate through right angles and optionally mirror the result.",
        [["Degrees", "90", "180", "270"], flip],
        (_, c, r, m) => orient(c, r, m),
    );
    const renderCrop = async (f, inputs) =>
        orient((await decode(f)).canvas, Number(inputs[6].value), "None").canvas;
    t(
        "Image Cropper",
        "Drag to crop, type precise coordinates or choose a ratio, rotation or circle mask.",
        [
            photo,
            ...cropFields,
            ["Shape", "Free", "1:1", "4:5", "16:9", "9:16", "3:2", "Circle"],
            ["Rotation", "0", "90", "180", "270"],
        ],
        async ([f, x, y, w, h, shape], ctx) => {
            const src = await renderCrop(f, ctx.inputs);
            if (x < 0 || y < 0 || x >= src.width || y >= src.height || w < 0 || h < 0)
                throw Error("Check the crop bounds.");
            const g = crop(
                src,
                x,
                y,
                Math.min(w || src.width, src.width - x),
                Math.min(h || src.height, src.height - y),
            );
            if (shape === "Circle") {
                g.globalCompositeOperation = "destination-in";
                g.beginPath();
                g.arc(
                    g.canvas.width / 2,
                    g.canvas.height / 2,
                    Math.min(g.canvas.width, g.canvas.height) / 2,
                    0,
                    Math.PI * 2,
                );
                g.fill();
            }
            return send(g, ctx);
        },
        { action: "Crop image", enhance: require("./selectionEditor").selectionEditor(renderCrop, 1, true) },
    );
    edit(
        "Photo Editor",
        "Adjust brightness, contrast, saturation and image rotation.",
        ["#Brightness %=100", "#Contrast %=100", "#Saturation %=100", "#Degrees=0"],
        (_, c, b, k, s, r) =>
            orient(filter(c, "brightness(" + b + "%) contrast(" + k + "%) saturate(" + s + "%)").canvas, r),
    );
    edit(
        "Image Transform",
        "Rotate by a custom angle and mirror along either axis.",
        ["#Angle=45", flip],
        (_, c, r, m) => orient(c, r, m),
    );
    edit(
        "Image Flip",
        "Mirror the image across a horizontal or vertical axis.",
        [["Direction", "Horizontal", "Vertical"]],
        (_, c, m) => orient(c, 0, m),
    );
    for (const name of ["Remove Metadata", "EXIF Remover"])
        edit(
            name,
            name === "EXIF Remover"
                ? "Discard camera tags by rendering the photo as a new PNG."
                : "Export a fresh PNG from the visible pixels without the original metadata.",
            [],
            (g) => g,
            name === "Remove Metadata" ? t : security,
        );
    for (const name of ["Image Metadata", "EXIF Viewer"])
        (name === "Image Metadata" ? t : security)(
            name,
            name === "EXIF Viewer"
                ? "Read available EXIF tags, including exposure and GPS information."
                : "Inspect camera, capture and location tags stored in the selected image.",
            [photo],
            async ([f]) => (await metadata.parse(f)) || "No readable metadata.",
        );
    for (const name of ["Image Dimensions", "Image Viewer"])
        t(
            name,
            name === "Image Viewer"
                ? "Preview a picture at its original aspect ratio and check the pixel count."
                : "View your image and inspect its native dimensions and aspect ratio.",
            [photo],
            async ([f], ctx) => {
                const { canvas: c } = await decode(f);
                ctx.show(c);
                return { width: c.width, height: c.height, aspect: c.width / c.height, bytes: f.size };
            },
        );
    t(
        "Image Optimizer",
        "Encode a smaller WebP at a chosen quality level.",
        [photo, "#Quality %=78"],
        async ([f, q], ctx) => send(await decode(f), ctx, "webp", q / 100),
    );
    for (const name of [
        "JPG To PNG",
        "PNG To JPG",
        "JPG To WebP",
        "PNG To WebP",
        "WebP To JPG",
        "WebP To PNG",
        "AVIF To JPG",
        "AVIF To PNG",
        "BMP To PNG",
        "GIF To PNG",
        "SVG to PNG",
    ]) {
        const [source, target] = name.toLowerCase().split(" to ");
        t(
            name,
            "Export " +
                source.toUpperCase() +
                " pixels as a " +
                target.toUpperCase() +
                " image using your browser’s decoder.",
            ["*Source=." + source + (source === "jpg" ? ",.jpeg" : "")],
            async ([f], ctx) => {
                const g = await decode(f);
                if (target === "jpg") {
                    g.globalCompositeOperation = "destination-over";
                    g.fillStyle = "white";
                    g.fillRect(0, 0, g.canvas.width, g.canvas.height);
                }
                return send(g, ctx, target === "jpg" ? "jpeg" : target);
            },
        );
    }
    for (const name of [
        "Batch Resize",
        "Batch Convert",
        "Batch Compress",
        "Batch Rotate",
        "Batch Crop",
        "Batch Images",
    ]) {
        const sizes = name === "Batch Resize" || name === "Batch Images",
            rotate = name === "Batch Rotate",
            cut = name === "Batch Crop";
        t(
            name,
            name === "Batch Images"
                ? "Resize a set of pictures and choose their shared export format."
                : name === "Batch Compress"
                  ? "Set one quality level for a folder of images and download an archive."
                  : "Apply the same " +
                    (sizes ? "width" : rotate ? "rotation" : cut ? "crop" : "output format and quality") +
                    " to multiple images and download a ZIP.",
            [
                multi,
                ...(sizes ? ["#Width=800"] : rotate ? ["#Degrees=90"] : cut ? cropFields : []),
                ["Format", "webp", "jpeg", "png"],
                "#Quality %=82",
            ],
            async ([files, ...a], ctx) => {
                const q = a.pop(),
                    ext = a.pop(),
                    out = [];
                for (const f of files) {
                    let g = await decode(f);
                    const c = g.canvas;
                    if (sizes) g = fit(c, a[0], Math.round((c.height * a[0]) / c.width));
                    else if (cut) g = crop(c, ...a);
                    else if (rotate) g = orient(c, a[0]);
                    out.push(
                        new File(
                            [await blob(g, ext, q / 100)],
                            out.length + 1 + "-" + f.name.replace(/\.\w+$/, "") + "." + ext,
                        ),
                    );
                }
                ctx.save(await pack(out), "images.zip");
                return out.length + " files";
            },
        );
    }
    for (const name of ["Image Redact", "Image Pixelate"])
        edit(
            name,
            name === "Image Redact"
                ? "Cover a specified region with a solid rectangle."
                : "Mosaic the selected rectangular region.",
            cropFields,
            (g, c, x, y, w, h) => {
                if (name === "Image Redact") g.fillRect(x, y, w || c.width, h || c.height);
                else g.drawImage(pixelate(crop(c, x, y, w, h).canvas, 12).canvas, x, y);
            },
        );
    t(
        "Image Split",
        "Split a picture into equal grid tiles and collect them in a ZIP.",
        [photo, "#Rows=2", "#Columns=2"],
        async ([f, r, n], ctx) => {
            if (!Number.isInteger(r) || !Number.isInteger(n) || r * n > 200 || Math.min(r, n) < 1)
                throw Error("Use 1–200 tiles.");
            const { canvas: c } = await decode(f),
                out = [];
            for (let y = 0; y < r; y++)
                for (let x = 0; x < n; x++) {
                    const left = Math.floor((c.width * x) / n),
                        top = Math.floor((c.height * y) / r);
                    out.push(
                        new File(
                            [
                                await blob(
                                    crop(
                                        c,
                                        left,
                                        top,
                                        Math.floor((c.width * (x + 1)) / n) - left,
                                        Math.floor((c.height * (y + 1)) / r) - top,
                                    ),
                                ),
                            ],
                            y + "-" + x + ".png",
                        ),
                    );
                }
            ctx.save(await pack(out), "tiles.zip");
            return out.length + " tiles";
        },
    );
    for (const name of [
        "Image Combine",
        "Contact Sheet",
        "Screenshot Stitch Vertical",
        "Screenshot Stitch Horizontal",
        "Sprite Sheet Generator",
    ]) {
        const vertical = name === "Screenshot Stitch Vertical",
            horizontal = name === "Screenshot Stitch Horizontal";
        t(
            name,
            vertical
                ? "Stack screenshots in order from top to bottom."
                : horizontal
                  ? "Join screenshots side by side."
                  : name === "Contact Sheet"
                    ? "Build a thumbnail sheet with a custom column count."
                    : name === "Sprite Sheet Generator"
                      ? "Pack square sprite cells into a single PNG texture."
                      : "Lay out images in a grid of equal cells.",
            [multi, ...(vertical || horizontal ? [] : ["#Columns=3", "#Cell size=256"])],
            async ([files, n, size], ctx) => {
                let total = 0,
                    images = [];
                for (const f of files) {
                    const { canvas: c } = await decode(f);
                    total += c.width * c.height;
                    if (total > 32e6) throw Error("Choose smaller pictures.");
                    images.push(c);
                }
                const widths = images.map((i) => i.width),
                    heights = images.map((i) => i.height),
                    sum = (v) => v.reduce((a, b) => a + b, 0);
                const g = surface(
                    vertical ? Math.max(...widths) : horizontal ? sum(widths) : n * size,
                    horizontal
                        ? Math.max(...heights)
                        : vertical
                          ? sum(heights)
                          : Math.ceil(files.length / n) * size,
                );
                images.forEach((c, i) => {
                    if (vertical || horizontal)
                        g.drawImage(
                            c,
                            vertical ? 0 : sum(widths.slice(0, i)),
                            vertical ? sum(heights.slice(0, i)) : 0,
                        );
                    else
                        g.drawImage(
                            fit(c, size, size, true).canvas,
                            (i % n) * size,
                            Math.floor(i / n) * size,
                        );
                });
                return send(g, ctx);
            },
        );
    }
    for (const name of ["Color Extractor", "Image Palette"])
        t(
            name,
            name === "Image Palette"
                ? "Create a swatch strip from the most common tones in a picture."
                : "Sample frequent colors and copy their hex codes.",
            [photo, "#Colors=6"],
            async ([f, n], ctx) => {
                const g = fit((await decode(f)).canvas, 128, 128),
                    map = new Map();
                pixels(g, (r, b, c) => {
                    const key =
                        "#" +
                        [r, b, c]
                            .map((v) => (Math.round(v / 17) * 17).toString(16).padStart(2, "0"))
                            .join("");
                    map.set(key, 1 + (map.get(key) || 0));
                    return [r, b, c];
                });
                return [...map]
                    .sort((a, b) => b[1] - a[1])
                    .slice(0, Math.min(64, n))
                    .map(([h]) => {
                        const e = document.createElement("div");
                        e.style.cssText = "width:48px;height:48px;background:" + h;
                        ctx.show(e);
                        return h;
                    })
                    .join("\n");
            },
        );
    t(
        "Image Compare",
        "Overlay two images at a chosen blend level.",
        [photo, "*Comparison=image/*", "#Blend %=50"],
        async ([a, b, n], ctx) => {
            const g = await decode(a);
            g.globalAlpha = n / 100;
            g.drawImage((await decode(b)).canvas, 0, 0, g.canvas.width, g.canvas.height);
            return send(g, ctx);
        },
    );
    for (const name of ["Image Watermark", "Meme Generator", "Add Caption", "Add Text To Image"])
        edit(
            name,
            {
                "Image Watermark": "Overlay a signature or mark at your preferred opacity.",
                "Meme Generator": "Position a punchline on a photo and download the result.",
                "Add Caption": "Typeset a short caption at a chosen height.",
            }[name] || "Add a line of custom lettering with adjustable size, position and opacity.",
            ["Text", "#Font px=40", "%Color=#ffffff", "#Vertical %=85", "#Opacity %=100"],
            (g, c, s, n, k, y, a) => {
                g.globalAlpha = a / 100;
                return caption(g, s, n, k, (c.height * y) / 100);
            },
        );
    for (const [name, fx] of [
        ["Grayscale Image", "grayscale"],
        ["Sepia Filter", "sepia"],
        ["Invert Image", "invert"],
        ["Blur Image", "blur"],
        ["Hue Shift", "hue-rotate"],
    ]) {
        const unit = fx === "blur" ? "px" : fx === "hue-rotate" ? "deg" : "%";
        edit(
            name,
            "Apply " + fx + " with adjustable strength.",
            ["#Strength " + unit + "=" + (unit === "px" ? 5 : 100)],
            (_, c, n) => filter(c, fx + "(" + n + unit + ")"),
        );
    }
    for (const name of ["Image Filters", "Image Effects"])
        edit(
            name,
            name === "Image Effects"
                ? "Preview a preset transformation and save the resulting photo."
                : "Apply a color or focus effect and preview the result.",
            [
                [
                    "Effect",
                    "grayscale(100%)",
                    "sepia(100%)",
                    "blur(4px)",
                    "saturate(200%)",
                    "contrast(150%)",
                    "invert(100%)",
                ],
            ],
            (_, c, v) => filter(c, v),
        );
    edit(
        "Duotone Generator",
        "Map shadows and highlights onto two chosen colors.",
        ["%Dark=#071436", "%Light=#ffbb72"],
        (g, c, d, l) => {
            const a = rgb(d),
                b = rgb(l);
            return pixels(g, (_, u, v, y) => a.map((x, i) => x + ((b[i] - x) * y) / 255));
        },
    );
    for (const [name, label, n, fn] of [
        ["Posterize Image", "Levels", 5, (x, n) => (Math.round((x * (n - 1)) / 255) * 255) / (n - 1)],
        ["Threshold Image", "Luminance cutoff", 127, (x, n, y) => (y >= n ? 255 : 0)],
        ["Film Grain", "Noise strength", 32, (x, n) => x + n * (Math.random() - 0.5)],
        ["Gamma Correction", "Gamma", 1.5, (x, n) => 255 * (x / 255) ** (1 / n)],
        ["Solarize Image", "Solarization threshold", 128, (x, n) => (x > n ? 255 - x : x)],
    ])
        edit(
            name,
            "Tune the " + label.toLowerCase() + " and export processed pixels.",
            ["#" + label + "=" + n],
            (g, c, v) => {
                if (v <= 0 || (name === "Posterize Image" && v <= 1)) throw Error("Increase the setting.");
                return pixels(g, (r, b, k, y) => [r, b, k].map((x) => fn(x, v, y)));
            },
        );
    for (const [name, k, offset] of [
        ["Emboss Image", [-2, -1, 0, -1, 1, 1, 0, 1, 2], 128],
        ["Edge Detection", [-1, -1, -1, -1, 8, -1, -1, -1, -1], 0],
        ["Photo To Sketch", [-1, -1, -1, -1, 8, -1, -1, -1, -1], 0],
        ["Sharpen Image", [0, -1, 0, -1, 5, -1, 0, -1, 0], 0],
    ]) {
        edit(
            name,
            "Filter neighboring pixels to produce a " + name.toLowerCase() + " effect.",
            [],
            (g, c) => {
                const data = g.getImageData(0, 0, c.width, c.height).data;
                return pixels(g, (r, b, p, y, i) => {
                    const a = [0, 1, 2].map((ch) =>
                        k.reduce(
                            (sum, m, j) =>
                                sum +
                                m *
                                    (data[i + ch + 4 * ((j % 3) - 1 + (Math.floor(j / 3) - 1) * c.width)] ??
                                        data[i + ch]),
                            offset,
                        ),
                    );
                    return name === "Photo To Sketch"
                        ? Array(3).fill(255 - Math.abs(a[0] + a[1] + a[2]) / 3)
                        : a;
                });
            },
        );
    }
    edit("Halftone Generator", "Turn luminance into a grid of ink dots.", ["#Dot spacing=8"], (g, c, n) => {
        if (n < 2) throw Error("Use at least 2 pixels.");
        const d = g.getImageData(0, 0, c.width, c.height).data;
        g.fillStyle = "white";
        g.fillRect(0, 0, c.width, c.height);
        g.fillStyle = "black";
        for (let y = 0; y < c.height; y += n)
            for (let x = 0; x < c.width; x += n) {
                g.beginPath();
                g.arc(x, y, n * (1 - d[(x + y * c.width) * 4] / 255) * 0.7, 0, Math.PI * 2);
                g.fill();
            }
    });
    edit("Pixel Art Maker", "Reduce detail using large square pixels.", ["#Block size=12"], (_, c, n) =>
        pixelate(c, n),
    );
    edit(
        "Colorize Image",
        "Tint the image while retaining original luminance.",
        ["%Tint=#67bdff"],
        (g, c, h) => {
            const tint = rgb(h);
            return pixels(g, (r, b, k, y) => tint.map((x) => (x * y) / 255));
        },
    );
    edit("Vignette Effect", "Fade the outer edges to black.", [], (g, c) => {
        const r = Math.hypot(c.width, c.height) / 2,
            b = g.createRadialGradient(c.width / 2, c.height / 2, r * 0.3, c.width / 2, c.height / 2, r);
        b.addColorStop(0, "#0000");
        b.addColorStop(1, "#000d");
        g.fillStyle = b;
        g.fillRect(0, 0, c.width, c.height);
    });
    for (const name of ["Image Color Blindness", "Color Blindness Simulator"])
        edit(
            name,
            name === "Color Blindness Simulator"
                ? "Compare a picture under three simulated color deficiencies."
                : "Approximate how red, green or blue sensitivity affects a photo.",
            [["Simulation", "Protanopia", "Deuteranopia", "Tritanopia"]],
            (g, c, m) =>
                pixels(g, (r, v, b) =>
                    m === "Protanopia"
                        ? [0.57 * r + 0.43 * v, 0.56 * r + 0.44 * v, 0.24 * v + 0.76 * b]
                        : m === "Deuteranopia"
                          ? [0.625 * r + 0.375 * v, 0.7 * r + 0.3 * v, 0.3 * v + 0.7 * b]
                          : [r, 0.43 * v + 0.57 * b, 0.48 * v + 0.52 * b],
                ),
        );

    edit(
        "Image Border",
        "Add an even border outside the image.",
        ["#Thickness=20", "%Border=#ffffff"],
        (_, c, n, h) => {
            const g = surface(c.width + 2 * n, c.height + 2 * n);
            g.fillStyle = h;
            g.fillRect(0, 0, g.canvas.width, g.canvas.height);
            g.drawImage(c, n, n);
            return g;
        },
    );
    for (const name of ["Rounded Corners", "Circle Crop", "Profile Picture Maker"])
        edit(
            name,
            name === "Circle Crop"
                ? "Save a centered circular cutout with transparent corners."
                : name === "Profile Picture Maker"
                  ? "Create a round avatar from the middle of your image."
                  : "Clip the picture to a transparent rounded mask.",
            name === "Rounded Corners" ? ["#Radius=40"] : [],
            (_, c, r) => {
                const w = Math.min(c.width, c.height),
                    g = surface(r == null ? w : c.width, r == null ? w : c.height);
                g.beginPath();
                g.roundRect(0, 0, g.canvas.width, g.canvas.height, r ?? w / 2);
                g.clip();
                g.drawImage(c, (g.canvas.width - c.width) / 2, (g.canvas.height - c.height) / 2);
                return g;
            },
            name === "Profile Picture Maker" ? social : t,
        );
    for (const [name, label] of [
        ["Screenshot Studio", "Screenshot"],
        ["Browser Mockup", "Browser"],
        ["macOS Window Frame", "macOS"],
        ["Windows Window Frame", "Windows"],
        ["Phone Mockup", "Phone"],
        ["Laptop Mockup", "Laptop"],
    ])
        edit(
            name,
            "Place a screenshot inside a " + label + " frame on a custom background.",
            ["%Background=#365bb0", "Title=" + label],
            (_, c, col, title) => {
                const w = c.width,
                    h = c.height,
                    phone = name === "Phone Mockup",
                    laptop = name === "Laptop Mockup",
                    g = surface(w + 144, h + 180);
                g.fillStyle = col;
                g.fillRect(0, 0, w + 144, h + 180);
                g.fillStyle = "#12151b";
                g.beginPath();
                g.roundRect(56, 42, w + 32, h + 92, phone ? 42 : 14);
                g.fill();
                g.drawImage(c, 72, 100);
                g.fillStyle = "white";
                g.font = "16px sans-serif";
                g.fillText(title, phone ? 90 : 146, 78, w * 0.6);
                if (laptop) g.fillRect(28, h + 134, w + 88, 10);
                else if (phone) g.fillRect(72 + w * 0.35, h + 116, w * 0.3, 4);
                else if (name === "Windows Window Frame") g.fillText("−   □   ×", w - 16, 77);
                else
                    ["#f76c65", "#eead35", "#72d38f"].forEach((v, i) => {
                        g.fillStyle = v;
                        g.beginPath();
                        g.arc(80 + i * 18, 72, 6, 0, 7);
                        g.fill();
                    });
                return g;
            },
        );
    for (const name of ["GIF Maker", "GIF Maker Media"])
        (name === "GIF Maker" ? t : group("Media"))(
            name,
            name === "GIF Maker Media"
                ? "Combine stills in order with a fixed frame delay."
                : "Make a looping GIF from ordered still images.",
            [multi, "#Frame delay ms=250"],
            async ([files, ms], ctx) => {
                const gif = GIFEncoder();
                let w, h;
                for (const f of files) {
                    const c = (await decode(f)).canvas;
                    w ??= Math.min(800, c.width);
                    h ??= Math.round((c.height * w) / c.width);
                    frame(fit(c, w, h, true), ms, gif);
                }
                ctx.save(finish(gif), "animation.gif");
                return files.length + " frames";
            },
        );
    for (const name of ["Favicon Generator", "Image to ICO", "App Icon Generator"])
        t(
            name,
            name === "Image to ICO"
                ? "Turn a centered crop into a 128-pixel ICO file."
                : name === "Favicon Generator"
                  ? "Package an ICO and multiple PNG favicon sizes for a website."
                  : "Prepare square app icons in common sizes from one source image.",
            [photo],
            async ([f], ctx) => {
                const c = (await decode(f)).canvas;
                if (name !== "App Icon Generator")
                    ctx.save(await icon(fit(c, 128, 128, true)), "favicon.ico");
                if (name !== "Image to ICO")
                    ctx.save(
                        await pack(
                            await Promise.all(
                                [16, 32, 48, 180, 192, 512].map(
                                    async (n) => new File([await blob(fit(c, n, n, true))], n + ".png"),
                                ),
                            ),
                        ),
                        "icons.zip",
                    );
                return send(fit(c, 128, 128, true), ctx);
            },
        );
    t(
        "Letter / Emoji Favicon",
        "Draw a letter or emoji on a custom square icon.",
        ["Character=T", "%Background=#224588"],
        ([s, h], ctx) => {
            const g = surface(128, 128);
            g.fillStyle = h;
            g.fillRect(0, 0, 128, 128);
            return send(caption(g, s, 88, "white", 64), ctx);
        },
    );
    for (const [name, color] of [
        ["Remove Background", "#ffffff"],
        ["Remove White Background", "#ffffff"],
        ["Signature Extractor", "#ffffff"],
        ["Green Screen Remover", "#00ff00"],
    ])
        edit(
            name,
            {
                "Remove White Background": "Make white and near-white pixels transparent.",
                "Signature Extractor": "Isolate ink from solid paper using a color tolerance.",
                "Green Screen Remover": "Key out a green backdrop and save a transparent PNG.",
            }[name] || "Remove a solid background using color distance and tolerance.",
            ["%Key color=" + color, "#Tolerance=60"],
            (g, c, h, tol) => {
                const [x, y, z] = rgb(h);
                return pixels(g, (r, v, b) =>
                    Math.hypot(r - x, v - y, b - z) < tol ? [0, 0, 0, 0] : [r, v, b],
                );
            },
        );
    t(
        "Image To ASCII",
        "Map image brightness to a text character ramp.",
        [photo, "#Columns=80"],
        async ([f, n]) => {
            const c = (await decode(f)).canvas,
                g = fit(c, n, Math.max(1, Math.round(((n * c.height) / c.width) * 0.48))),
                chars = "@%#*+=-:. ";
            let s = "";
            pixels(g, (r, v, b, l, i) => {
                s += (i && (i / 4) % n === 0 ? "\n" : "") + chars[Math.round((l / 255) * 9)];
                return [r, v, b];
            });
            return s;
        },
    );
    t("Image To Base64", "Embed a local image in a Base64 data URL.", [photo], ([f]) => {
        if (f.size > 8e6) throw Error("Choose less than 8 MB.");
        return new Promise((ok, no) => {
            const r = new FileReader();
            r.onload = () => ok(r.result);
            r.onerror = no;
            r.readAsDataURL(f);
        });
    });
    for (const name of [
        "Placeholder Image Generator",
        "Background Generator",
        "Mesh Gradient Generator",
        "Pattern Generator",
        "Noise Texture Generator",
        "CSS Pattern Generator",
    ])
        t(
            name,
            name === "CSS Pattern Generator"
                ? "Copy a repeating CSS dot pattern in two colors."
                : name === "Pattern Generator"
                  ? "Draw a repeating tile design as a custom-sized PNG."
                  : "Generate a custom " +
                    (name === "Noise Texture Generator"
                        ? "grain texture"
                        : name === "Mesh Gradient Generator"
                          ? "mesh gradient"
                          : name === "Placeholder Image Generator"
                            ? "labeled placeholder"
                            : "background pattern") +
                    " at the size you need.",
            ["#Width=1200", "#Height=630", "%Base=#15264c", "%Accent=#76bbff", "Label"],
            ([w, h, a, b, s], ctx) => {
                const g = surface(w, h);
                g.fillStyle = a;
                g.fillRect(0, 0, w, h);
                g.fillStyle = b;
                if (name === "Noise Texture Generator")
                    pixels(g, () => {
                        const v = Math.random() * 255;
                        return [v, v, v];
                    });
                else if (name === "Mesh Gradient Generator" || name === "Background Generator") {
                    for (const [x, y] of [
                        [0.15, 0.3],
                        [0.8, 0.75],
                    ]) {
                        const gr = g.createRadialGradient(w * x, h * y, 0, w * x, h * y, w * 0.55);
                        gr.addColorStop(0, b);
                        gr.addColorStop(1, a + "00");
                        g.fillStyle = gr;
                        g.fillRect(0, 0, w, h);
                    }
                } else if (name === "Placeholder Image Generator")
                    caption(g, s || w + " × " + h, h * 0.15, b, h / 2);
                else
                    for (let x = 8; x < w; x += 18)
                        for (let y = 8; y < h; y += 18) {
                            g.beginPath();
                            g.arc(x, y, 2, 0, 7);
                            g.fill();
                        }
                if (name === "CSS Pattern Generator") {
                    ctx.show(g.canvas);
                    return (
                        "background: radial-gradient(" + b + " 2px, transparent 2px) 0 0/18px 18px " + a + ";"
                    );
                }
                return send(g, ctx);
            },
        );
    t("GIF Frames", "Decode a GIF into downloadable PNG frames.", ["*Animation=.gif"], async ([f], ctx) => {
        if (!window.ImageDecoder) throw Error("This browser lacks ImageDecoder.");
        const dec = new ImageDecoder({ data: await f.arrayBuffer(), type: "image/gif" }),
            files = [];
        try {
            await dec.tracks.ready;
            for (let i = 0; i < dec.tracks.selectedTrack.frameCount; i++) {
                if (i >= 200) throw Error("Use up to 200 frames.");
                const { image } = await dec.decode({ frameIndex: i }),
                    g = surface(image.displayWidth, image.displayHeight);
                g.drawImage(image, 0, 0);
                image.close();
                files.push(new File([await blob(g)], i + ".png"));
            }
            ctx.save(await pack(files), "frames.zip");
            return files.length + " frames";
        } finally {
            dec.close();
        }
    });
    t(
        "Webcam Photo",
        "Take a still photo after granting camera access.",
        ["#Delay seconds=3"],
        async ([n], ctx) => {
            const stream = await navigator.mediaDevices.getUserMedia({ video: true }),
                stop = () => stream.getTracks().forEach((t) => t.stop());
            ctx.dispose(stop);
            try {
                const v = document.createElement("video");
                v.srcObject = stream;
                v.muted = true;
                v.playsInline = true;
                ctx.show(v);
                await v.play();
                await new Promise((r) => setTimeout(r, Math.max(0, Math.min(n, 60)) * 1000));
                const g = surface(v.videoWidth, v.videoHeight);
                g.drawImage(v, 0, 0);
                v.remove();
                return send(g, ctx);
            } finally {
                stop();
            }
        },
        { action: "Start camera" },
    );
    for (const [name, w, h] of [
        ["Social Image Maker", 1080, 1080],
        ["Social Image Resizer", 1200, 630],
        ["Instagram Post Image", 1080, 1080],
        ["Instagram Story Image", 1080, 1920],
        ["X Post Image", 1600, 900],
        ["X Header Image", 1500, 500],
        ["Linkedin Post Image", 1200, 627],
        ["Linkedin Banner Image", 1584, 396],
        ["Youtube Thumbnail Image", 1280, 720],
        ["Youtube Banner Image", 2560, 1440],
        ["OG Image Maker", 1200, 630],
    ])
        edit(
            name,
            name === "Instagram Post Image"
                ? "Prepare a square 1080-pixel post with an optional caption."
                : name === "OG Image Maker"
                  ? "Design a 1200 × 630 image for link previews."
                  : "Center-crop a picture for a " + w + " × " + h + " layout with optional lettering.",
            ["#Width=" + w, "#Height=" + h, "Overlay text", "%Color=#ffffff"],
            (_, c, x, y, s, col) => {
                const g = fit(c, x, y, true);
                return s ? caption(g, s, y * 0.085, col, y / 2) : g;
            },
            name === "OG Image Maker" ? group("Developer") : social,
        );
    group("Developer")(
        "Code To Image",
        "Render a code excerpt on a colored canvas.",
        ["@Code", "%Background=#152139", "#Font px=20"],
        ([s, col, n], ctx) => {
            const lines = s.split("\n"),
                g = surface(
                    Math.max(...lines.map((v) => v.length)) * n * 0.65 + 80,
                    lines.length * n * 1.5 + 80,
                );
            g.fillStyle = col;
            g.fillRect(0, 0, g.canvas.width, g.canvas.height);
            g.fillStyle = "white";
            g.font = n + "px monospace";
            lines.forEach((v, i) => g.fillText(v, 40, 40 + n + i * n * 1.5));
            return send(g, ctx);
        },
    );
};
Object.assign(module.exports, { surface, send, frame, finish, blob, decode, fit });
