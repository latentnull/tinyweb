const { copyFileSync, mkdirSync } = require("node:fs");
// Serve model data and workers locally. They are requested only by their tools.
mkdirSync("public/ocr", { recursive: true });
for (const [source, target] of [
    ["@neslinesli93/qpdf-wasm/dist/qpdf.wasm", "qpdf.wasm"],
    ["tesseract.js/dist/worker.min.js", "ocr/worker.min.js"],
    ["tesseract.js/dist/worker.min.js.LICENSE.txt", "ocr/worker.min.js.LICENSE.txt"],
    ["tesseract.js-core/tesseract-core-lstm.wasm.js", "ocr/core.wasm.js"],
    ["tesseract.js-core/LICENSE", "ocr/LICENSE"],
    ["@tesseract.js-data/eng/4.0.0_best_int/eng.traineddata.gz", "ocr/eng.traineddata.gz"],
])
    copyFileSync("node_modules/" + source, "public/" + target);
