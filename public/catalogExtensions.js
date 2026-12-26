const { fieldSpec } = require("./workbench");
const extensions = [];
function group(category) {
    return (name, description, fields, run, options = {}) => {
        const id =
            "local-" +
            name
                .normalize("NFKD")
                .replace(/[\u0300-\u036f]/g, "")
                .toLowerCase()
                .replace(/[^a-z0-9]+/g, "-")
                .replace(/-$/, "");
        const first = fieldSpec(fields[0]);
        extensions.push({
            name,
            description,
            category,
            id,
            fields,
            run,
            route: "#" + id + "Input",
            keywords: [],
            processing: "local",
            processingLabel: "Runs in your browser",
            accept: first.type === "file" ? first.value : null,
            ...options,
        });
    };
}
require("./writingTools")(group);
require("./dataWorkbench")(group);
require("./calculators")(group);
require("./imageWorkbench")(group);
require("./developerWorkbench")(group);
require("./privacyTools")(group);
require("./designWorkbench")(group);
require("./businessWorkbench")(group);
require("./timeWorkbench")(group);
require("./pdfWorkbench")(group);
require("./mediaWorkbench")(group);
require("./recognitionTools")(group);
module.exports = { extensions };
