import { organizeTags, checkPost, generateIds, decodeToken } from "./textExtras.js";

function workerAction(ui, title, read, show) {
    let worker, timeout;
    function stop() {
        clearTimeout(timeout);
        worker?.terminate();
        worker = null;
        button.disabled = false;
    }
    function clear() {
        stop();
        show(null);
        ui.message();
    }
    const button = ui.button(title, () => {
        clear();
        const request = read();
        worker = new Worker("/tool.worker.js");
        button.disabled = true;
        ui.message("Working…");
        worker.onmessage = ({ data }) => {
            stop();
            if (data.error) return ui.message(data.error, true);
            ui.message();
            show(data.value);
        };
        worker.onerror = () => {
            stop();
            ui.message("Processing stopped. Try a smaller input or reload the page.", true);
        };
        timeout = setTimeout(() => {
            stop();
            ui.message("Time limit reached. Simplify the pattern or shorten the input.", true);
        }, 3000);
        worker.postMessage(request);
    }, ui.body);
    ui.body.addEventListener("input", clear);
    ui.cleanup.push(stop);
}

function formatter(ui, choices) {
    const language = ui.field("Language", "Language", choices);
    const text = ui.field("Text", "Source", "textarea");
    ui.hint(choices[0] === "HTML" ? "Checks syntax, not document conformance. XML indentation can change whitespace."
        : "Checks formatting syntax. SQL uses the standard dialect and is never executed.");
    workerAction(ui, "Check and format", () => {
        if (language.value === "XML") {
            if (/<!DOCTYPE/i.test(text.value)) throw new Error("Remove the document type declaration before formatting XML.");
            const doc = new DOMParser().parseFromString(text.value, "application/xml");
            const errors = doc.getElementsByTagNameNS("*", "parsererror");
            if (Array.from(errors).some(node => node.namespaceURI?.includes("parsererror") ||
                node.namespaceURI === "http://www.w3.org/1999/xhtml")) {
                throw new Error("Invalid XML. Check tags, attributes and the root element.");
            }
        }
        return { kind: "format", language: language.value, text: text.value };
    }, value => {
        write(value || "");
        if (value) ui.message("Formatted successfully.");
    });
    const write = ui.output("Formatted source");
}

export const textAndDev = {
    replace(ui) {
        const text = ui.field("Text", "Original text", "textarea");
        const pattern = ui.field("Pattern", "Find");
        const replacement = ui.field("With", "Replace with");
        const regex = ui.field("Regex", "Use regex and $1 groups", "checkbox");
        ui.hint("Replaces all occurrences. Leave the replacement empty to remove matches.");
        workerAction(ui, "Replace all", () => ({
            text: text.value, pattern: pattern.value, replacement: replacement.value,
            flags: "g", literal: !regex.checked
        }), result => {
            write(result?.text || "");
            if (result) ui.message(result.count + " replaced.");
        });
        const write = ui.output();
    },
    diff(ui) {
        const before = ui.field("Before", "Original", "textarea");
        const after = ui.field("After", "Revised", "textarea");
        workerAction(ui, "Compare lines", () => ({
            kind: "diff", before: before.value, after: after.value
        }), parts => {
            view.replaceChildren();
            write();
            if (!parts) return;
            const symbols = { added: "+ ", removed: "- ", same: "  " };
            const lines = parts.map(({ type, text }) => {
                const line = text.replace(/\n$/, "").split("\n").map(s => symbols[type] + s).join("\n");
                view.append(ui.element("div", type, line));
                return line;
            });
            write(lines.join("\n"));
            ui.message(parts.some(part => part.type !== "same") ? "+ added, − removed" : "No differences.");
        });
        const view = ui.block("extraPreview diffView");
        const write = ui.output("Plain text diff");
    },
    tags(ui) {
        const text = ui.field("Text", "Tags separated by spaces, commas or #", "textarea");
        const write = ui.output("Sorted hashtags");
        ui.live(() => {
            const tags = organizeTags(text.value);
            write(tags.join(" "));
            ui.message(tags.length + " unique tags");
        });
    },
    post(ui) {
        const text = ui.field("Text", "Draft post", "textarea", "", ui.body, { maxLength: 100000 });
        const platform = ui.field("Platform", "Post type", ["Bluesky", "Threads", "Custom"]);
        const limit = ui.field("Limit", "Character limit", "number", 300, ui.body, { min: 1, max: 100000 });
        const info = ui.block("extraPreview");
        const write = ui.output("Within-limit preview");
        ui.hint("Estimates use visible characters. Platform rules for links and attachments can differ.");
        ui.live(() => {
            const custom = platform.value === "Custom";
            limit.readOnly = !custom;
            if (!custom) limit.value = platform.value === "Threads" ? 500 : 300;
            info.textContent = "";
            write();
            const { length, preview, hashtags, mentions } = checkPost(text.value, limit.valueAsNumber);
            const remaining = limit.valueAsNumber - length;
            info.textContent = [length + " characters", hashtags + " hashtags", mentions + " mentions"].join(" · ");
            ui.message(Math.abs(remaining) + (remaining < 0 ? " over the limit" : " remaining"), remaining < 0);
            write(preview);
        });
    },
    markup: ui => formatter(ui, ["HTML", "XML"]),
    code: ui => formatter(ui, ["SQL", "CSS"]),
    regex(ui) {
        const pattern = ui.field("Pattern", "Pattern without enclosing slashes");
        const flags = ui.field("Flags", "Flags", "text", "g");
        const text = ui.field("Text", "Sample text", "textarea");
        workerAction(ui, "Test pattern", () => ({
            pattern: pattern.value, flags: flags.value, text: text.value, test: true
        }), result => {
            write(result?.join("\n") || "");
            if (result) ui.message("Matches found: " + result.length);
        });
        const write = ui.output("Matches and capture groups");
    },
    uuid(ui) {
        const count = ui.field("Count", "Number of UUIDs (1–100)", "number", 1, ui.body, { min: 1, max: 100 });
        ui.button("Generate UUIDs", () => write(generateIds(count.valueAsNumber)), ui.body);
        const write = ui.output("Version 4 UUIDs");
        count.addEventListener("input", () => write());
    },
    jwt(ui) {
        ui.hint("Local decoding only. This does not verify the signature or prove that the claims are trustworthy.");
        const input = ui.field("Text", "JWT", "textarea", "", ui.body, { autocomplete: "off", maxLength: 100000 });
        ui.button("Decode token", () => write(JSON.stringify(decodeToken(input.value), null, 2)), ui.body);
        const write = ui.output("Unverified header and payload", "json");
        input.addEventListener("input", () => { write(); ui.message(); });
    }
};
