const Cropper = require("cropperjs");

// Keep pixel coordinates editable with the keyboard as an alternative to dragging.
function selectionEditor(render, first, presets = false) {
    return ({ inputs, block, cleanup, active, message, hint }) => {
        const [file] = inputs;
        const coords = inputs.slice(first, first + 4);
        const [aspect, rotation] = presets ? inputs.slice(first + 4) : [];
        const stage = block("cropStage");
        hint("Drag the handles to select a region or edit its coordinates above.");
        let cropper,
            version = 0;
        const ratio = () => {
            const [a, b] = (aspect?.value || "").split(":").map(Number);
            return aspect?.value === "Circle" ? 1 : a / b;
        };
        function destroy() {
            cropper?.destroy();
            cropper = null;
            stage.replaceChildren();
        }
        cleanup.push(() => {
            version++;
            destroy();
        });
        function update() {
            if (!cropper?.ready) return;
            const { x, y, width, height } = cropper.getData(true);
            [x, y, width, height].forEach((v, i) => (coords[i].value = Math.max(0, v)));
        }
        function apply() {
            if (!cropper?.ready) return;
            const [x, y, w, h] = coords.map((f) => f.valueAsNumber || 0);
            const { naturalWidth, naturalHeight } = cropper.getCanvasData();
            cropper.setData({ x, y, width: w || naturalWidth - x, height: h || naturalHeight - y });
            update();
        }
        async function load() {
            const id = ++version;
            destroy();
            const selected = file.files[0];
            if (!selected) return;
            if (selected.size > 50 * 1024 ** 2)
                return message("Use a file under 50 MB for an interactive preview.", true);
            try {
                const canvas = await render(selected, inputs);
                if (!active() || id !== version) return;
                stage.classList.toggle("round", aspect?.value === "Circle");
                stage.append(canvas);
                cropper = new Cropper(canvas, {
                    viewMode: 1,
                    autoCropArea: 1,
                    zoomable: false,
                    rotatable: false,
                    checkOrientation: false,
                    aspectRatio: ratio(),
                    ready() {
                        if (presets) update();
                        else apply();
                    },
                    cropend: update,
                });
            } catch (e) {
                if (id === version && active()) message(e.message, true);
            }
        }
        file.addEventListener("change", load);
        for (let i = 1; i < first; i++) inputs[i].addEventListener("change", load);
        coords.forEach((f) => f.addEventListener("change", apply));
        if (presets) {
            rotation.addEventListener("change", load);
            aspect.addEventListener("change", () => {
                stage.classList.toggle("round", aspect.value === "Circle");
                cropper?.setAspectRatio(ratio());
                update();
            });
        }
    };
}
module.exports = { selectionEditor };
