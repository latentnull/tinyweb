// Geometry is drawn in a 1000-unit square. The face stays parallel to the screen.
const TAU = Math.PI * 2;
const { sin, cos } = Math;
const tracks = [
    { radius: 441, start: -1.4, speed: 1, length: 0.97, color: "#9fcbbe" },
    { radius: 394, start: 2.25, speed: -1, length: 0.63, color: "#cf9a83" },
    { radius: 348, start: 0.38, speed: 2, length: 0.79, color: "#aaa7cf" },
];

function arc(ctx, r, start, end, stroke, width) {
    ctx.beginPath();
    ctx.arc(0, 0, r, start, end);
    ctx.lineWidth = width;
    ctx.strokeStyle = stroke;
    ctx.stroke();
}

function point(ctx, x, y, r, color) {
    ctx.beginPath();
    ctx.arc(x, y, r, 0, TAU);
    ctx.fillStyle = color;
    ctx.fill();
}

// Cache the matte relief and fine graduations independently of the moving parts.
function dial(ctx, light) {
    const rim = ctx.createLinearGradient(-260, -386, 250, 398);
    rim.addColorStop(0, light ? "#ffffff" : "#38393e");
    rim.addColorStop(0.33, light ? "#e0e6ee" : "#1f2024");
    rim.addColorStop(0.66, light ? "#cad3df" : "#111215");
    rim.addColorStop(1, light ? "#f8fbff" : "#2b2c30");
    arc(ctx, 390, 0, TAU, rim, 126);
    arc(ctx, 454, 0, TAU, "#73747966", 1.2);
    arc(ctx, 449, 0, TAU, light ? "#b1bccc" : "#111216", 6);
    arc(ctx, 327, 0, TAU, light ? "#a9b5c6" : "#0c0d10", 5);
    const plate = ctx.createRadialGradient(0, 0, 0, 0, 0, 325);
    plate.addColorStop(0, light ? "#ffffff" : "#17181b");
    plate.addColorStop(0.86, light ? "#f4f7fc" : "#141518");
    plate.addColorStop(1, light ? "#e5ebf6" : "#0e0f12");
    point(ctx, 0, 0, 325, plate);
    arc(ctx, 322, 0, TAU, "#b6b9c130", 1);
    arc(ctx, 474, 0, TAU, "#a2a6b124", 1);
    for (let i = 0; i < 180; i++) {
        const angle = (TAU * i) / 180;
        const end = i % 15 === 0 ? 482 : i % 5 === 0 ? 473 : 468;
        ctx.beginPath();
        ctx.moveTo(461 * cos(angle), 461 * sin(angle));
        ctx.lineTo(end * cos(angle), end * sin(angle));
        ctx.strokeStyle = i % 15 === 0 ? "#aeb1bb90" : "#9498a053";
        ctx.lineWidth = i % 5 === 0 ? 1.7 : 1.3;
        ctx.stroke();
    }
    for (const { radius } of tracks) {
        arc(ctx, radius, 0, TAU, light ? "#a7b4c4" : "#08090b", 5);
        arc(ctx, radius + 3, 0, TAU, "#e7ebf322", 1);
    }
}

// Project a gently twisted band. Depth changes both the radius and the light
// on each contour, so the metal rolls without tilting the whole circle.
function band(ctx, phase, light) {
    const samples = 240;
    for (let edge = 0; edge < 9; edge++) {
        const v = edge / 8 - 0.5;
        ctx.beginPath();
        for (let i = 0; i < samples; i++) {
            const a = (i / samples) * TAU;
            const twist = 0.96 * sin(3 * a + phase) + 0.28 * cos(2 * a - phase);
            const z = 22 * v * sin(twist) + 12 * cos(2 * a - phase);
            const r = ((370 + 26 * v * cos(twist)) * 1400) / (1400 - z);
            ctx.lineTo(r * cos(a), r * sin(a));
        }
        ctx.closePath();
        ctx.lineWidth = edge === 0 || edge === 8 ? 1.4 : 1;
        ctx.strokeStyle = light ? "#52698845" : edge === 0 || edge === 8 ? "#d1d3d635" : "#c4c9d021";
        ctx.stroke();
    }
}

// Interpolate corresponding vertices of two closed curves. Blending the
// lobe count itself would open a seam at fractional scroll positions.
function contours(ctx, from, to, t, phase, color) {
    function radius(index, a, u) {
        const wave = (3 + (index % 5)) * a + phase + index * 0.37 + u * 2;
        const depth = 54 * sin(wave) + 30 * cos(2 * a - phase + u);
        return (
            ((122 + 57 * u + 26 * cos(wave) + 18 * sin(a * (1 + Math.floor(index / 5)) - phase)) * 850) /
            (850 - depth)
        );
    }
    ctx.strokeStyle = color;
    ctx.lineWidth = 1.6;
    for (let line = 0; line < 15; line++) {
        const u = line / 14;
        ctx.beginPath();
        for (let i = 0; i < 180; i++) {
            const a = (i * TAU) / 180;
            const start = radius(from, a, u);
            const r = t === 0 ? start : start + (radius(to, a, u) - start) * t;
            ctx.lineTo(r * cos(a), r * sin(a));
        }
        ctx.closePath();
        ctx.stroke();
    }
}

export function createRing(canvas, colors) {
    const ctx = canvas.getContext("2d");
    const base = document.createElement("canvas");
    const step = TAU / colors.length;
    let light;
    const channels = colors.map((hex) =>
        hex
            .slice(1)
            .match(/../g)
            .map((v) => parseInt(v, 16)),
    );
    function resize(size) {
        const nextLight = document.documentElement.dataset.theme === "light";
        const pixels = Math.max(
            1,
            Math.min(1800, Math.round(size * Math.min(2, window.devicePixelRatio || 1.5))),
        );
        if (canvas.width === pixels && canvas.height === pixels && nextLight === light) return;
        light = nextLight;
        canvas.width = canvas.height = base.width = base.height = pixels;
        const layer = base.getContext("2d");
        for (const surface of [ctx, layer])
            surface.setTransform(pixels / 1000, 0, 0, pixels / 1000, pixels / 2, pixels / 2);
        dial(layer, light);
    }
    function paint(phase, progress, keyboardSector) {
        ctx.clearRect(-500, -500, 1000, 1000);
        ctx.drawImage(base, -500, -500, 1000, 1000);
        const rotation = phase + progress * step;
        band(ctx, rotation * 2, light);
        ctx.lineCap = "round";
        for (const { radius, start, speed, length, color } of tracks) {
            const a = start + rotation * speed;
            const tail = a - length * Math.sign(speed);
            const endX = radius * cos(a),
                endY = radius * sin(a);
            const trail = ctx.createLinearGradient(radius * cos(tail), radius * sin(tail), endX, endY);
            trail.addColorStop(0, color + "20");
            trail.addColorStop(0.8, color);
            trail.addColorStop(1, color);
            arc(ctx, radius, Math.min(tail, a), Math.max(tail, a), trail, 4);
        }
        const p = Math.max(0, progress - 1),
            from = Math.floor(p),
            to = Math.min(colors.length - 1, from + 1);
        const f = p - from,
            t = f * f * (3 - 2 * f);
        const rgb = channels[from].map((v, i) =>
            Math.round((v + (channels[to][i] - v) * t) * (light ? 0.65 : 1)),
        );
        const ink = "rgb(" + rgb.join(" ") + ")";
        const reveal = Math.max(0, Math.min(1, (progress - 0.36) / 0.64));
        if (reveal > 0) {
            ctx.globalAlpha = reveal * 0.54;
            contours(ctx, from, to, t, phase + progress * 0.55, ink);
        }
        ctx.globalAlpha = keyboardSector < 0 ? reveal : 1;
        const a = (keyboardSector < 0 ? from + t : keyboardSector) * step - Math.PI / 2;
        arc(ctx, 454, a - step * 0.43, a + step * 0.43, keyboardSector < 0 ? ink : colors[keyboardSector], 3);
        ctx.globalAlpha = 1;
    }
    return { resize, paint };
}
