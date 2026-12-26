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

function halo(ctx, x, y, r, color) {
    const glow = ctx.createRadialGradient(x, y, 0, x, y, r);
    glow.addColorStop(0, color);
    glow.addColorStop(1, color.slice(0, 7) + "00");
    ctx.fillStyle = glow;
    ctx.fillRect(x - r, y - r, r * 2, r * 2);
}

function point(ctx, x, y, r, color) {
    ctx.beginPath();
    ctx.arc(x, y, r, 0, TAU);
    ctx.fillStyle = color;
    ctx.fill();
}

// Cache the matte relief and fine graduations independently of the moving parts.
function dial(ctx) {
    const rim = ctx.createLinearGradient(-260, -386, 250, 398);
    rim.addColorStop(0, "#38393e");
    rim.addColorStop(0.33, "#1f2024");
    rim.addColorStop(0.66, "#111215");
    rim.addColorStop(1, "#2b2c30");
    arc(ctx, 390, 0, TAU, rim, 126);
    arc(ctx, 454, 0, TAU, "#73747966", 1.2);
    arc(ctx, 449, 0, TAU, "#111216", 6);
    arc(ctx, 327, 0, TAU, "#0c0d10", 5);
    const plate = ctx.createRadialGradient(0, 0, 0, 0, 0, 325);
    plate.addColorStop(0, "#17181b");
    plate.addColorStop(0.86, "#141518");
    plate.addColorStop(1, "#0e0f12");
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
        arc(ctx, radius, 0, TAU, "#08090b", 5);
        arc(ctx, radius + 3, 0, TAU, "#e7ebf322", 1);
    }
}

// Project a gently twisted band. Depth changes both the radius and the light
// on each contour, so the metal rolls without tilting the whole circle.
function band(ctx, phase) {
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
        ctx.strokeStyle = edge === 0 || edge === 8 ? "#d1d3d635" : "#c4c9d021";
        ctx.stroke();
    }
}

// Each scene changes the shape of the fine central contours.
function contours(ctx, index, phase, color) {
    const lobes = 3 + (index % 5);
    const offset = index * 0.37;
    for (let line = 0; line < 15; line++) {
        const u = line / 14;
        ctx.beginPath();
        for (let i = 0; i < 180; i++) {
            const a = (i / 180) * TAU;
            const wave = lobes * a + phase + offset + u * 2;
            const z = 54 * sin(wave) + 30 * cos(2 * a - phase + u);
            const r =
                ((122 + 57 * u + 26 * cos(wave) + 18 * sin(a * (1 + Math.floor(index / 5)) - phase)) * 850) /
                (850 - z);
            ctx.lineTo(r * cos(a), r * sin(a));
        }
        ctx.closePath();
        ctx.lineWidth = 1.6;
        ctx.strokeStyle = color + "83";
        ctx.stroke();
    }
}

export function createRing(canvas, colors) {
    const ctx = canvas.getContext("2d");
    const base = document.createElement("canvas");
    const step = TAU / colors.length;
    function resize(size) {
        const pixels = Math.max(1, Math.min(2000, Math.round(size * 2)));
        if (canvas.width === pixels && canvas.height === pixels) return;
        canvas.width = canvas.height = base.width = base.height = pixels;
        const layer = base.getContext("2d");
        for (const surface of [ctx, layer])
            surface.setTransform(pixels / 1000, 0, 0, pixels / 1000, pixels / 2, pixels / 2);
        dial(layer);
    }
    function paint(phase, progress, index, hover, pointer) {
        ctx.clearRect(-500, -500, 1000, 1000);
        ctx.drawImage(base, -500, -500, 1000, 1000);
        const rotation = phase + progress * step;
        band(ctx, rotation * 2);
        ctx.lineCap = "round";
        for (const { radius, start, speed, length, color } of tracks) {
            const a = start + rotation * speed;
            const tail = a - length * Math.sign(speed);
            const endX = radius * cos(a),
                endY = radius * sin(a);
            const trail = ctx.createLinearGradient(radius * cos(tail), radius * sin(tail), endX, endY);
            trail.addColorStop(0, color + "20");
            trail.addColorStop(0.8, color);
            trail.addColorStop(1, "#e3e1dc");
            arc(ctx, radius, Math.min(tail, a), Math.max(tail, a), trail, 4);
            point(ctx, endX, endY, 4.8, color);
        }
        if (index) contours(ctx, index - 1, phase + progress * 0.55, colors[index - 1]);
        const active = hover < 0 ? index - 1 : hover;
        if (active >= 0) {
            const a = active * step - Math.PI / 2;
            arc(ctx, 454, a - step * 0.43, a + step * 0.43, colors[active], 3);
        }
        if (pointer) halo(ctx, pointer.x, pointer.y, 115, (colors[active] || "#ddddf0") + "28");
    }
    return { resize, paint };
}
