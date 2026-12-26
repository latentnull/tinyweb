import { ensureTool } from "./moreTools.js";
import {
    createElement,
    House,
    History,
    Star,
    ChevronDown,
    CodeXml,
    Images,
    Shapes,
    ShieldCheck,
    Files,
    Link2,
    Folder,
    Wrench,
    Type,
    BriefcaseBusiness,
    Calculator,
    AtSign,
    AudioLines,
    ArrowUpRight,
    ArrowRight,
    X,
    Search,
    UserRound,
    Keyboard,
    Share2,
    ChevronRight,
    QrCode,
    FileStack,
    Braces,
    LockKeyhole,
    Clipboard,
    ScanText,
    FileImage,
    Video,
    Palette,
    Timer,
    KeyRound,
    Archive,
    FileText,
    Hash,
} from "lucide";
import { toolCatalog, getToolCategories, filterToolCatalog } from "./toolCatalog.js";
import { bindFileDropZone, formatFileSize } from "./localToolSupport.js";
import { matchCatalogFile, textOptions, workerTools } from "./fileMatches.js";
import { buildModel } from "./categoryModel.js";

const byId = (id) => document.getElementById(id);
const icons = {
    recent: History,
    favorites: Star,
    chevron: ChevronDown,
    search: Search,
    close: X,
    user: UserRound,
    keyboard: Keyboard,
    arrowUpRight: ArrowUpRight,
    Data: Braces,
    PDF: FileStack,
    Links: Link2,
    Sharing: Share2,
    Developer: CodeXml,
    Images,
    Design: Shapes,
    Security: ShieldCheck,
    Documents: Files,
    Utilities: Wrench,
    Text: Type,
    Files: Folder,
    Media: AudioLines,
    Career: BriefcaseBusiness,
    Business: Calculator,
    Social: AtSign,
    "qr-code": QrCode,
    "pdf-merge": FileStack,
    "json-formatter": Braces,
    "password-generator": LockKeyhole,
    "clipboard-sharing": Clipboard,
    "text-counter": ScanText,
    "image-compressor": FileImage,
    video: Video,
    "color-converter": Palette,
    "timestamp-converter": Timer,
    jwt: KeyRound,
    zip: Archive,
    resume: FileText,
    tags: Hash,
};
const colors = {
    Data: "#82caff",
    PDF: "#ff98a6",
    Links: "#72c7ff",
    Sharing: "#9086ff",
    Developer: "#b778ff",
    Images: "#f278dc",
    Design: "#ff6e9e",
    Security: "#ff806d",
    Documents: "#ffad55",
    Utilities: "#ffdb74",
    Text: "#bced7a",
    Files: "#6bf5ae",
    Media: "#46e4db",
    Career: "#4cd2fb",
    Business: "#5391ff",
    Social: "#7086ff",
};
const categories = getToolCategories().slice(1);
const tools = new Map(toolCatalog.map((tool) => [tool.id, tool]));
const inCategory = (category) => toolCatalog.filter((tool) => tool.category === category);
const categoryRoute = (category) => "#category/" + category.toLowerCase();

function icon(type) {
    return createElement(typeof type === "string" ? icons[type] : type, { "aria-hidden": "true" });
}
function node(tag, cls, ...children) {
    const element = document.createElement(tag);
    element.className = cls;
    element.append(...children);
    return element;
}
function link(href, cls, ...children) {
    const element = node("a", cls, ...children);
    element.href = href;
    return element;
}
function badge(category, id) {
    const span = node("span", "badge", icon(icons[id] || category));
    span.style.setProperty("--tint", colors[category]);
    return span;
}
function toolCount(n) {
    return n + (n === 1 ? " tool" : " tools");
}
function readIds(key) {
    try {
        const value = JSON.parse(localStorage.getItem("tinyweb-" + key));
        if (Array.isArray(value)) return [...new Set(value.filter((id) => tools.has(id)))];
    } catch {
        /* Storage may be disabled. */
    }
    return [];
}
const lists = { recent: readIds("recent"), favorites: readIds("favorites") };
function save(key, ids) {
    lists[key] = ids;
    try {
        localStorage.setItem("tinyweb-" + key, JSON.stringify(ids));
    } catch {
        /* Keep the in-memory list for this visit. */
    }
    updateLibrary();
}
function favorite(tool) {
    const button = node("button", "star", icon(Star));
    button.dataset.favorite = tool.id;
    button.setAttribute("aria-label", "Favorite " + tool.name);
    button.setAttribute("aria-pressed", String(lists.favorites.includes(tool.id)));
    return button;
}
function summary(tool) {
    const title = node("strong", "", tool.name);
    const body = node("span", "summaryBody", title, node("span", "", tool.description));
    const action = link(
        tool.route,
        "toolCatalogItem",
        badge(tool.category, tool.id),
        body,
        node("small", "processing", tool.processing === "local" ? "Local" : tool.processingLabel),
    );
    action.dataset.toolId = tool.id;
    return node("article", "summary", action, favorite(tool));
}
function cards(items) {
    return node("div", "summaryGrid", ...items.map(summary));
}
function empty(key) {
    return node(
        "p",
        "empty",
        key === "favorites" ? "Star a tool to keep it here." : "Tools you open will appear here.",
    );
}
function updateLibrary() {
    byId("recentTotal").textContent = lists.recent.length || "";
    byId("favoriteTotal").textContent = lists.favorites.length || "";
    document.querySelectorAll("[data-favorite]").forEach((button) => {
        button.setAttribute("aria-pressed", String(lists.favorites.includes(button.dataset.favorite)));
    });
}

const menuLinks = new Map();
function buildNavigation() {
    document.querySelectorAll("[data-icon]").forEach((el) => el.replaceWith(icon(el.dataset.icon)));
    const groups = byId("toolGroups");
    for (const category of categories) {
        const items = inCategory(category);
        const panel = node("div", "categoryOptions");
        panel.id = "options-" + category.toLowerCase();
        panel.hidden = true;
        const toggle = node(
            "button",
            "groupTitle",
            badge(category),
            category,
            node("small", "", String(items.length)),
            icon("chevron"),
        );
        toggle.type = "button";
        toggle.setAttribute("aria-expanded", "false");
        toggle.setAttribute("aria-controls", panel.id);
        toggle.onclick = () => {
            const opening = panel.hidden;
            collapseCategories();
            if (!opening) return;
            toggle.setAttribute("aria-expanded", "true");
            panel.hidden = false;
            toggle.scrollIntoView({ block: "nearest" });
            if (panel.getBoundingClientRect().bottom > menu.getBoundingClientRect().bottom)
                menu.scrollTop += toggle.getBoundingClientRect().top - menu.getBoundingClientRect().top - 6;
        };
        panel.append(
            ...items.map((tool) => {
                const entry = link(tool.route, "toolOption", tool.name);
                entry.dataset.toolId = tool.id;
                return entry;
            }),
            link(categoryRoute(category), "viewCategory", "View category", icon("arrowUpRight")),
        );
        groups.append(node("section", "menuGroup", toggle, panel));
    }
    for (const link of menu.querySelectorAll("a[href]")) menuLinks.set(link.hash, link);
    updateLibrary();
}

// Reuse the tool links when scrolling back to a visited category.
const sceneLinks = new Map();
function renderScene(category, index) {
    const items = inCategory(category);
    byId("sceneLabel").textContent =
        "Category " + String(index).padStart(2, "0") + "  /  " + toolCount(items.length);
    byId("sceneTitle").textContent = category;
    byId("sceneLink").href = categoryRoute(category);
    byId("sceneList").scrollTop = 0;
    byId("sceneList").classList.toggle("many", items.length > 5);
    if (!sceneLinks.has(category))
        sceneLinks.set(
            category,
            items.map((tool) => {
                const label = node("span", "", node("strong", "", tool.name));
                if (items.length <= 3) label.append(node("small", "", tool.description));
                return link(tool.route, "sceneTool", badge(category, tool.id), label, icon(ArrowUpRight));
            }),
        );
    byId("sceneList").replaceChildren(...sceneLinks.get(category));
}

function renderDirectory(page, items, category) {
    const target = byId("directory");
    const head = node(
        "div",
        "sectionHead",
        node("h1", "", page),
        node("small", "mono", toolCount(items.length)),
    );
    target.replaceChildren(head);
    if (category) head.firstChild.prepend(badge(category));
    if (page === "Recent" && items.length) {
        const clear = node("button", "plain", "Clear history");
        clear.onclick = () => {
            save("recent", []);
            navigate("#recent", true);
        };
        head.append(clear);
    }
    if (!items.length) target.append(empty(page.toLowerCase()));
    else target.append(cards(items));
}

function showTool(tool) {
    ensureTool(tool);
    const form = document.querySelector('.toolCard[data-tool-id="' + tool.id + '"]');
    const panel = form.closest(".toolPanel");
    document
        .querySelectorAll(".toolPanel")
        .forEach((item) => item.classList.toggle("hidden", item !== panel));
    document.querySelectorAll(".toolCard[data-tool-id]").forEach((item) => {
        item.hidden = item !== form;
    });
    const heading = node("h1", "", badge(tool.category, tool.id), tool.name);
    byId("detailHeading").replaceChildren(
        node("div", "sectionHead", heading, favorite(tool)),
        node("p", "", tool.description, node("small", "processing", tool.processingLabel)),
    );
    const related = inCategory(tool.category)
        .filter((item) => item !== tool)
        .slice(0, 3);
    byId("related").hidden = !related.length;
    byId("related").replaceChildren(node("h2", "", "More in " + tool.category), cards(related));
    save("recent", [tool.id, ...lists.recent.filter((id) => id !== tool.id)].slice(0, 12));
    const input = byId(tool.route.slice(1));
    return input.closest(".hidden, [hidden]") ? form.querySelector("select") : input;
}

let experience;
function navigate(hash, replace = false, initial = false) {
    const aliases = { "#linksPanel": "#urlInput", "#sharePanel": "#fileInput", "#utilitiesPanel": "#tools" };
    hash = aliases[hash] || hash || "#home";
    const tool = toolCatalog.find((item) => item.route === hash);
    // Release media devices, workers and document buffers on leaving their workspace.
    const previous = document.querySelector(".toolCard:not([hidden])[data-tool-id^=local-]");
    if (previous && previous.dataset.toolId !== tool?.id) {
        previous.disposeWorkbench();
        previous.remove();
    }
    const category = categories.find((item) => categoryRoute(item) === hash);
    const key = hash.slice(1);
    const list = Object.hasOwn(lists, key) && lists[key];
    const directory = category || list;
    const title = tool?.name || category || (list ? key[0].toUpperCase() + key.slice(1) : "Home");
    const home = !tool && !directory && hash !== "#howItWorks" && hash !== "#footer";
    document.body.classList.toggle("landing", home);
    if (!initial && location.hash !== hash) {
        if (!byId("home").hidden) history.replaceState({ scene: experience.current() }, "");
        history[replace ? "replaceState" : "pushState"]({}, "", hash);
    }
    document.querySelectorAll("dialog[open]").forEach((el) => el.close());
    setMenu(false);
    closeSearch();
    byId("home").hidden = !home;
    byId("detail").hidden = !tool;
    byId("directory").hidden = !directory;
    byId("howItWorks").hidden = hash !== "#howItWorks" && hash !== "#footer";
    const crumbs = byId("crumbs");
    crumbs.replaceChildren(link("#home", "", icon(House), "Home"));
    if (tool) crumbs.append(icon(ChevronRight), link(categoryRoute(tool.category), "", tool.category));
    if (!home) crumbs.append(icon(ChevronRight), node("span", "", title));
    document.title = title + " · tinyweb";
    menu.querySelector('[aria-current="page"]')?.removeAttribute("aria-current");
    menuLinks.get(hash)?.setAttribute("aria-current", "page");
    let focus = byId("content");
    if (directory)
        renderDirectory(title, category ? inCategory(category) : list.map((id) => tools.get(id)), category);
    if (tool) focus = showTool(tool);
    else if (hash === "#howItWorks" || hash === "#footer") focus = byId(key);
    if (focus !== byId("content") && !tool) focus.tabIndex = -1;
    if (!initial || tool) focus.focus({ preventScroll: true });
    if (home) experience.show(hash === "#categories" ? 1 : 0, initial);
    else {
        experience.hide();
        window.scrollTo(0, 0);
    }
    if (hash === "#tools") {
        allTools.focus();
        setMenu(true);
    }
    if (tool && focus.getBoundingClientRect().bottom > innerHeight) focus.scrollIntoView({ block: "center" });
}

const search = byId("toolSearch");
const results = byId("searchResults");
const searchBox = byId("headerSearch");
const allTools = byId("allTools");
const menu = byId("toolsMenu");
const mobileSearch = byId("mobileSearch");

function collapseCategories() {
    for (const el of menu.querySelectorAll('.groupTitle[aria-expanded="true"]')) {
        el.setAttribute("aria-expanded", "false");
        el.nextElementSibling.hidden = true;
    }
}
function setMenu(open) {
    menu.hidden = !open;
    allTools.setAttribute("aria-expanded", String(open));
    if (open) {
        closeSearch();
        collapseCategories();
        menu.scrollTop = 0;
    }
}
function closeSearch() {
    searchBox.classList.remove("searching");
    mobileSearch.setAttribute("aria-expanded", "false");
    search.value = "";
    results.hidden = true;
    results.replaceChildren();
    byId("searchStatus").textContent = "";
}
function startSearch() {
    setMenu(false);
    searchBox.classList.add("searching");
    mobileSearch.setAttribute("aria-expanded", "true");
    search.focus({ preventScroll: true });
}
function dismissSearch() {
    closeSearch();
    if (mobileSearch.offsetWidth) mobileSearch.focus({ preventScroll: true });
    else search.focus({ preventScroll: true });
}

function setupNavigation() {
    allTools.onclick = () => setMenu(menu.hidden);
    allTools.onkeydown = (event) => {
        if (!["ArrowDown", "ArrowUp"].includes(event.key)) return;
        event.preventDefault();
        setMenu(true);
        const entries = menu.querySelectorAll(".groupTitle");
        entries[event.key === "ArrowDown" ? 0 : entries.length - 1].focus();
    };
    mobileSearch.onclick = startSearch;
    byId("closeSearch").onclick = dismissSearch;
    search.onfocus = () => setMenu(false);
    search.oninput = () => {
        const query = search.value.trim();
        const matches = query ? filterToolCatalog(query) : [];
        const status = !query ? "" : matches.length ? toolCount(matches.length) : "No tools found";
        byId("searchStatus").textContent = status;
        results.hidden = !query;
        results.replaceChildren(
            node("span", "searchCount", status),
            ...matches.map((t) => link(t.route, "mini", badge(t.category, t.id), t.name)),
        );
        results.scrollTop = 0;
    };
    search.onkeydown = (e) => {
        if (results.hidden || e.isComposing) return;
        const links = results.querySelectorAll("a");
        if (e.key === "Enter") {
            e.preventDefault();
            links[0]?.click();
        } else if (e.key === "ArrowDown" || e.key === "ArrowUp") {
            e.preventDefault();
            links[e.key === "ArrowDown" ? 0 : links.length - 1]?.focus();
        }
    };
    // Use ordinary links, so Tab, modified clicks and the browser's context menu still work.
    for (const panel of [menu, results]) {
        panel.onkeydown = (e) => {
            if (panel === menu && (e.key === "ArrowRight" || e.key === "ArrowLeft")) {
                const toggle = e.target.closest(".menuGroup")?.querySelector(".groupTitle");
                if (!toggle) return;
                e.preventDefault();
                const open = e.key === "ArrowRight";
                if (toggle.nextElementSibling.hidden === open) toggle.click();
                (open ? toggle.nextElementSibling.firstElementChild : toggle).focus();
                return;
            }
            if (e.target.tagName === "SELECT" || !["ArrowDown", "ArrowUp", "Home", "End"].includes(e.key))
                return;
            e.preventDefault();
            const links = [...panel.querySelectorAll("a,button")].filter((el) => !el.closest("[hidden]"));
            const index = links.indexOf(e.target);
            if (panel === results && e.key === "ArrowUp" && index === 0) return search.focus();
            const next =
                e.key === "Home"
                    ? 0
                    : e.key === "End"
                      ? links.length - 1
                      : index + (e.key === "ArrowDown" ? 1 : -1);
            links[(next + links.length) % links.length]?.focus();
        };
    }
    function closeOutside(event) {
        if (!menu.hidden && !event.target.closest("#allTools,#toolsMenu")) setMenu(false);
        if (!searchBox.contains(event.target) && (search.value || searchBox.classList.contains("searching")))
            closeSearch();
    }
    document.addEventListener("focusin", closeOutside);
    document.addEventListener("pointerdown", closeOutside);
    function shortcuts() {
        if (!menu.hidden) allTools.focus();
        setMenu(false);
        byId("shortcuts").showModal();
    }
    byId("keys").onclick = shortcuts;
    document.addEventListener("keydown", (event) => {
        if (document.querySelector("dialog[open]") || event.metaKey || event.altKey || event.ctrlKey) return;
        if (event.key === "Escape") {
            if (!menu.hidden) {
                setMenu(false);
                allTools.focus();
            } else if (searchBox.contains(event.target)) {
                event.preventDefault();
                dismissSearch();
            }
            return;
        }
        if (event.target.closest("input, textarea, select, [contenteditable]")) return;
        if (event.key === "/") {
            event.preventDefault();
            startSearch();
        }
        if (event.key === "?") shortcuts();
    });
    document.addEventListener("click", (event) => {
        const action = event.target.closest("a[href^='#']");
        if (
            action &&
            !event.ctrlKey &&
            !event.metaKey &&
            !event.shiftKey &&
            !event.altKey &&
            action.hash !== "#content"
        ) {
            event.preventDefault();
            navigate(action.hash);
            return;
        }
        const button = event.target.closest("[data-favorite]");
        if (button) {
            const id = button.dataset.favorite;
            const next = lists.favorites.filter((item) => item !== id);
            if (next.length === lists.favorites.length) next.unshift(id);
            save("favorites", next);
            if (location.hash === "#favorites") navigate("#favorites", true);
        }
    });
    document.querySelectorAll("dialog").forEach((dialog) => {
        dialog.querySelector("[data-close]").onclick = () => dialog.close();
        dialog.onclick = (event) => {
            if (event.target !== dialog) return;
            const bounds = dialog.getBoundingClientRect();
            if (
                event.clientX < bounds.left ||
                event.clientX > bounds.right ||
                event.clientY < bounds.top ||
                event.clientY > bounds.bottom
            )
                dialog.close();
        };
    });
    window.addEventListener("hashchange", () => {
        if (location.hash !== "#content") navigate(location.hash, false, true);
    });
}

function setFilePrompt(selected) {
    const pick = byId("pickFile");
    pick.querySelector("strong").textContent = selected ? "Change file" : "Drop your files";
    pick.setAttribute("aria-label", selected ? "Change file" : "Drop your files or choose a file");
}

function setupDrop() {
    const input = byId("homeFile");
    const panel = byId("picker");
    const actions = byId("suggestions");
    const note = byId("pickerNote");
    // Retain the File and its action handlers in this tab while browsing categories.
    let selectedFile = null;
    function showFinder(atStart) {
        const visible = atStart && selectedFile !== null;
        if (!visible && panel.contains(document.activeElement))
            byId("experience").focus({ preventScroll: true });
        panel.hidden = !visible;
        byId("experience").classList.toggle("matching", visible);
    }
    byId("pickFile").onclick = () => input.click();
    input.onchange = () => {
        if (input.files[0]) choose(input.files[0]);
        input.value = "";
    };
    bindFileDropZone(byId("experience"), (files) => choose(files[0]));
    function dismiss() {
        selectedFile = null;
        showFinder(true);
        setFilePrompt(false);
        actions.replaceChildren();
        byId("pickerName").textContent = "";
        note.textContent = "";
        byId("pickFile").focus({ preventScroll: true });
    }
    byId("clearFile").onclick = dismiss;
    document.addEventListener("keydown", (event) => {
        if (
            event.key === "Escape" &&
            !panel.hidden &&
            !document.querySelector("dialog[open]") &&
            !event.target.closest(".siteHeader")
        )
            dismiss();
    });
    panel.onkeydown = (event) => {
        if (!["ArrowDown", "ArrowUp"].includes(event.key)) return;
        event.preventDefault();
        const buttons = [...panel.querySelectorAll("button")];
        const index = buttons.indexOf(event.target);
        const next =
            index < 0
                ? event.key === "ArrowDown"
                    ? 1
                    : buttons.length - 1
                : index + (event.key === "ArrowDown" ? 1 : -1);
        buttons[(next + buttons.length) % buttons.length]?.focus();
    };

    function choose(file) {
        selectedFile = file;
        const maxShare = (byId("accountBar").hidden ? 25 : 100) * 1024 * 1024;
        const { matches, general, note: reason, format } = matchCatalogFile(file, maxShare, toolCatalog);
        const type = file.type || (format ? format.toUpperCase() : "Unknown type");
        byId("pickerName").textContent = [file.name, type, formatFileSize(file.size)].join(" · ");
        byId("pickerTitle").textContent = matches.length ? "Tools for your file" : "No matching tools";
        note.textContent = reason || (matches.length ? "" : "No tool matches this file format.");
        actions.replaceChildren(...matches.map((id) => option(id, true)));
        if (general.length) {
            const more = node("div", "generalActions", node("h3", "", "General file actions"));
            more.append(...general.map((id) => option(id, false)));
            actions.append(more);
        }
        experience.finder();
        setFilePrompt(true);
        showFinder(true);
        panel.scrollTop = 0;
        byId("pickerTitle").focus({ preventScroll: true });

        function option(id, specific) {
            const tool = tools.get(id);
            const unpack = specific && id === "zip";
            const label = unpack ? "Inspect ZIP" : id === "zip" ? "Create ZIP" : tool.name;
            const button = node(
                "button",
                "mini",
                badge(tool.category, id),
                label,
                node("small", "", id === "file-sharing" ? "Upload after confirmation" : "Local"),
            );
            button.onclick = async () => {
                ensureTool(tool);
                const field = unpack ? byId("zipArchive") : document.querySelector(tool.route);
                try {
                    if (field.type === "file") {
                        const data = new DataTransfer();
                        data.items.add(file);
                        field.files = data.files;
                        field.dispatchEvent(new Event("change", { bubbles: true }));
                    } else {
                        // Only an explicit tool choice authorizes reading the file.
                        const text = await file.text();
                        if (
                            selectedFile !== file ||
                            panel.hidden ||
                            byId("home").hidden ||
                            !button.isConnected
                        )
                            return;
                        if (workerTools.has(id) && text.length > 100000) {
                            note.textContent =
                                tool.name +
                                " accepts up to 100,000 characters. Choose another tool or a shorter file.";
                            return;
                        }
                        for (const [key, value] of Object.entries(textOptions(id, format))) {
                            const select = byId(key);
                            select.value = value;
                            select.dispatchEvent(new Event("change", { bubbles: true }));
                        }
                        field.value = text;
                        field.dispatchEvent(new Event("input", { bubbles: true }));
                    }
                    navigate(tool.route);
                    field.focus({ preventScroll: true });
                } catch {
                    note.textContent = "Unable to open this file. Select it directly in the tool instead.";
                }
            };
            return button;
        }
    }
    return showFinder;
}

export function initializeDashboard() {
    buildNavigation();
    history.scrollRestoration = "manual";
    setupNavigation();
    const showFinder = setupDrop();
    experience = buildModel(
        categories.map((name) => ({
            name,
            color: colors[name],
            count: inCategory(name).length,
        })),
        (name) => {
            const items = inCategory(name);
            byId("modelTitle").replaceChildren(
                badge(name),
                node("span", "categoryName", name),
                node("small", "mono", toolCount(items.length)),
            );
            byId("modelTools").replaceChildren(
                cards(items),
                link(categoryRoute(name), "allCategory", "View category", icon(ArrowRight)),
            );
            byId("modelDialog").showModal();
            byId("modelDialog").scrollTop = 0;
        },
        renderScene,
        showFinder,
    );
    navigate(location.hash, false, true);
}
