function number(value, min, max) {
    if (!Number.isFinite(value) || value < min || value > max) throw new Error("Enter values from " + min + " to " + max + ".");
    return value;
}

function gradientCss(type, angle, stops) {
    if (stops.length < 2) throw new Error("Add at least two colors.");
    const start = type === "Radial" ? "radial-gradient(circle" : "linear-gradient(" + number(angle, 0, 360) + "deg";
    const colors = stops.map(({ color, position }) => ({ color, position: number(position, 0, 100) }))
        .sort((a, b) => a.position - b.position);
    return start + ", " + colors.map(stop => stop.color + " " + stop.position + "%").join(", ") + ")";
}

function shadowCss(layers) {
    return layers.map(({ x, y, blur, spread, color, opacity, inset }) => {
        const alpha = Math.round(number(opacity, 0, 100) * 255 / 100).toString(16).padStart(2, "0");
        const sizes = [number(x, -100, 100), number(y, -100, 100), number(blur, 0, 150), number(spread, -100, 100)];
        return (inset ? "inset " : "") + sizes.map(n => n + "px").join(" ") + " " + color + alpha;
    }).join(", ");
}

function editor(ui, gradient) {
    const preview = ui.block("designPreview");
    const sample = gradient ? preview : ui.element("div", "shadowSample", "Preview");
    if (!gradient) preview.append(sample);
    const list = [];
    const row = gradient && ui.block();
    const type = gradient && ui.field("Type", "Type", ["Linear", "Radial"], "", row);
    const angle = gradient && ui.field("Angle", "Angle (°)", "number", 120, row, { min: 0, max: 360 });
    const groups = ui.block("extraBody");
    const add = ui.button(gradient ? "Add color" : "Add layer", () => { append(); update(); }, ui.body);
    const write = ui.output("CSS", "css");
    function append() {
        const group = ui.block("extraGroup", groups);
        const fields = ui.block("extraRow", group);
        function numeric(key, label, value, min, max) {
            return ui.field(key, label, "number", value, fields, { min, max });
        }
        const color = ui.field("", "Color", "color", gradient ? ["#3478f6", "#c4edfa"][list.length] || "#a18cff" : "#20355f", fields);
        let read;
        if (gradient) {
            const position = numeric("", "Position (%)", [0, 100][list.length] ?? 50, 0, 100);
            read = () => ({ color: color.value, position: position.valueAsNumber });
        } else {
            const x = numeric(list.length ? "" : "X", "Horizontal (px)", 0, -100, 100);
            const y = numeric("", "Vertical (px)", 10, -100, 100);
            const blur = numeric("", "Blur (px)", 24, 0, 150);
            const spread = numeric("", "Spread (px)", 0, -100, 100);
            const opacity = numeric("", "Opacity (%)", 25, 0, 100);
            const inset = ui.field("", "Inset", "checkbox", false, fields);
            read = () => ({ x: x.valueAsNumber, y: y.valueAsNumber, blur: blur.valueAsNumber,
                spread: spread.valueAsNumber, opacity: opacity.valueAsNumber, color: color.value, inset: inset.checked });
        }
        const remove = ui.button("Remove", () => {
            group.remove();
            list.splice(list.findIndex(item => item.group === group), 1);
            if (!gradient) list[0].group.querySelector('input[type="number"]').id = "shadowX";
            update();
        }, group);
        list.push({ group, read, remove });
    }
    append();
    if (gradient) append();
    const update = ui.live(() => {
        add.disabled = list.length >= 10;
        list.forEach(item => { item.remove.disabled = list.length <= (gradient ? 2 : 1); });
        if (angle) angle.disabled = type.value === "Radial";
        write();
        const values = list.map(item => item.read());
        const property = gradient ? "background" : "box-shadow";
        sample.style.removeProperty(property);
        const value = gradient ? gradientCss(type.value, angle.valueAsNumber, values) : shadowCss(values);
        sample.style.setProperty(property, value);
        write(property + ": " + value + ";");
    });
}

module.exports = { gradientCss, shadowCss, designTools: { gradient: ui => editor(ui, true), shadow: ui => editor(ui, false) } };
