// The catalog contains field definitions. Only mount a form once its route is opened.
const { downloadBlob } = require("./localToolSupport");
function fieldSpec(spec) {
    if (Array.isArray(spec)) return { label: spec[0], type: spec.slice(1), value: spec[1] };
    const [label, value = ""] = spec.split(/=(.*)/s);
    const types = {
        "#": "number",
        "@": "textarea",
        "%": "color",
        "!": "password",
        "?": "checkbox",
        "~": "date",
        "^": "datetime-local",
        "*": "file",
        "+": "file",
    };
    const prefix = label[0],
        type = types[prefix] || "text";
    return { label: type === "text" ? label : label.slice(1), type, value, multiple: prefix === "+" };
}
function mountWorkbench(ui, tool) {
    const { body, block, button, field, output, message, cleanup, active } = ui;
    let dispose = [];
    const disposeAll = () => {
        for (const fn of dispose.splice(0)) fn();
    };
    cleanup.push(disposeAll);
    const form = block("benchGrid");
    const inputs = tool.fields.map((spec, i) => {
        const { type, value, label, multiple } = fieldSpec(spec);
        const props =
            type === "number" ? { step: "any" } : type === "file" ? { accept: value, multiple } : {};
        const box = field(i ? "Param" + i : "Input", label, type, type === "file" ? "" : value, form, props);
        if (tool.directory) box.webkitdirectory = true;
        if (type === "textarea" || type === "file") box.parentElement.classList.add("wide");
        return box;
    });
    if (tool.mount) {
        tool.mount({ ...ui, inputs });
        return;
    }
    tool.enhance?.({ ...ui, inputs });
    const controls = document.createElement("div");
    controls.className = "benchInputs";
    controls.append(...body.children);
    body.classList.add("workbench");
    body.append(controls);
    const results = block("benchResults");
    const media = block("benchPreview", results);
    const render = button(tool.action || "Run", async () => {
        disposeAll();
        media.replaceChildren();
        write("");
        const values = inputs.map((box, i) => {
            if (box.type === "file") {
                const files = Array.from(box.files);
                if (!files.length && tool.optionalFiles?.includes(i)) return null;
                if (!files.length) throw Error("Choose a file first.");
                if (files.reduce((n, f) => n + f.size, 0) > 150 * 1024 ** 2)
                    throw Error("Choose up to 150 MB at once.");
                return box.multiple ? files : files[0];
            }
            if (box.type === "checkbox") return box.checked;
            if (box.type === "number") {
                if (!Number.isFinite(box.valueAsNumber))
                    throw Error("Enter a number for " + fieldSpec(tool.fields[i]).label + ".");
                return box.valueAsNumber;
            }
            if (!i && !box.value) throw Error("Provide an input first.");
            return box.value;
        });
        const ctx = {
            show(node) {
                if (active()) media.append(node);
            },
            save(blob, name) {
                if (!active()) return;
                const btn = button("Download " + name, () => downloadBlob(blob, name), media);
                btn.classList.add("actionButton");
            },
            dispose(fn) {
                if (active()) dispose.push(fn);
                else fn();
            },
            active,
            inputs,
            message,
        };
        const result = await tool.run(values, ctx);
        if (!active()) return;
        if (result instanceof Blob) ctx.save(result, tool.id + "." + (result.type.split("/")[1] || "bin"));
        else if (result !== undefined && result !== null) {
            const text = typeof result === "object" ? JSON.stringify(result, null, 2) : String(result);
            if (!text) message("No matching results.");
            else write(text);
        }
    });
    const write = output("Output", tool.extension || "txt");
    inputs.forEach((box) =>
        box.addEventListener("input", () => {
            if (!render.hasAttribute("aria-busy")) {
                write("");
                media.replaceChildren();
                disposeAll();
                message();
            }
        }),
    );
    results.append(body.lastElementChild);
    render.classList.add("actionButton");
    render.parentElement.prepend(render);
}
module.exports = { mountWorkbench, fieldSpec };
