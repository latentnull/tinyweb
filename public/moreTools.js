import { mountWorkbench } from "./workbench.js";
import { extraTools } from "./toolCatalog.js";
import { copyText, downloadBlob } from "./localToolSupport.js";
import { textAndDev } from "./textAndDev.js";
import { designTools } from "./designTools.js";
import { documentTools } from "./documentTools.js";
import { fileTools } from "./fileTools.js";

const tools = { ...textAndDev, ...designTools, ...documentTools, ...fileTools };

export function element(tag, className = "", text = "") {
    const node = document.createElement(tag);
    node.className = className;
    node.textContent = text;
    return node;
}

export function mountTools(container) {
    extraTools.forEach((tool, index) => {
        const card = element("section", "toolCard localToolCard extraCard");
        card.dataset.toolId = tool.id;
        const line = element("div", "cardTopline");
        line.append(element("span", "", tool.category.toUpperCase() + " / LOCAL"),
            element("span", "cardStep", String(18 + index)));
        const title = element("h3", "cardTitle", tool.name);
        title.id = tool.id + "Title";
        card.setAttribute("aria-labelledby", title.id);
        card.append(line, title);
        container.append(card);
        setup(card, tool);
    });
}

function setup(card, tool) {
    const body = element("div", "extraBody");
    const actions = element("div", "buttonRow localToolActions");
    const status = element("p", "statusMessage localToolStatus");
    status.setAttribute("role", "status");
    card.append(body, actions, status);
    const cleanup = [];
    let result = "";
    let active = true;

    function message(text = "", error = false) {
        status.textContent = text;
        status.classList.toggle("error", error);
    }
    function button(label, handler, parent = actions) {
        const btn = element("button", "secondaryButton", label);
        btn.type = "button";
        btn.addEventListener("click", async () => {
            if (btn.hasAttribute("aria-busy")) return;
            btn.setAttribute("aria-busy", "true");
            message();
            try {
                await handler();
            } catch (error) {
                message(error.message, true);
            } finally {
                btn.removeAttribute("aria-busy");
            }
        });
        parent.append(btn);
        return btn;
    }
    function field(key, label, type = "text", value = "", parent = body, props = {}) {
        const wrap = element("label", type === "checkbox" ? "extraCheck" : "extraField", label);
        const input = element(Array.isArray(type) ? "select" : type === "textarea" ? "textarea" : "input");
        if (key) input.id = tool.id + key;
        if (Array.isArray(type)) {
            type.forEach((option) => input.add(new Option(option, option)));
        } else if (type === "textarea") {
            input.rows = 4;
            input.spellcheck = false;
        } else {
            input.type = type;
            if (type === "text") {
                input.autocomplete = "off";
                input.spellcheck = false;
            }
        }
        Object.assign(input, props);
        if (type === "checkbox") input.checked = Boolean(value);
        else if (value !== "") input.value = value;
        wrap.append(input);
        parent.append(wrap);
        return input;
    }
    function block(className = "extraRow", parent = body) {
        const node = element("div", className);
        parent.append(node);
        return node;
    }
    function hint(text) {
        body.append(element("p", "textHint", text));
    }
    function output(label = "Result", extension = "txt") {
        const box = field("Result", label, "textarea", "", body, { readOnly: true });
        const copy = button("Copy", async () => {
            await copyText(result);
            message("Copied.");
        });
        const download = button("Download", () => {
            downloadBlob(new Blob([result], { type: "text/plain;charset=utf-8" }), tool.id + "." + extension);
        });
        copy.disabled = download.disabled = true;
        return (value = "") => {
            result = box.value = value;
            copy.disabled = download.disabled = !value;
        };
    }
    function live(render) {
        function update() {
            message();
            try {
                render();
            } catch (error) {
                message(error.message, true);
            }
        }
        body.addEventListener("input", update);
        update();
        return update;
    }
    const ui = {
        body,
        field,
        block,
        button,
        hint,
        output,
        message,
        live,
        cleanup,
        element,
        active: () => active,
    };
    if (tool.fields) mountWorkbench(ui, tool);
    else tools[tool.id](ui);
    function dispose() {
        active = false;
        for (const release of cleanup.splice(0)) release();
    }
    if (tool.fields) card.disposeWorkbench = dispose;
    button("Reset", () => {
        dispose();
        body.remove();
        status.remove();
        actions.remove();
        setup(card, tool);
        card.querySelector(tool.route).focus();
    });
}

export function ensureTool(tool) {
    if (!tool.fields || document.getElementById(tool.route.slice(1))) return;
    const card = element("section", "toolCard localToolCard extraCard");
    card.dataset.toolId = tool.id;
    card.hidden = true;
    document.querySelector(".utilityCards").append(card);
    setup(card, tool);
}
