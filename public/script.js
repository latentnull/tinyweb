import { upload } from "@vercel/blob/client";
import { mountTools } from "./moreTools.js";
import {
    bindFileDropZone,
    copyText,
    createObjectUrl,
    downloadBlob,
    formatFileSize,
    getFilesFromInput,
    resetTextTool
} from "./localToolSupport.js";
import {
    filterToolCatalog,
    getToolCategories,
    toolCatalog
} from "./toolCatalog.js";
import { formatJson } from "./jsonFormatter.js";
import { cleanText, countText, WORDS_PER_MINUTE } from "./textTools.js";
import { csvToJson, jsonToCsv, parseCsv } from "./csvConverter.js";
import {
    MAX_IMAGE_BATCH_BYTES,
    MAX_IMAGE_OUTPUT_BATCH_BYTES,
    computeResizeDimensions,
    createZipBlob,
    formatImageBytes,
    getImageOutputName,
    processImageFile,
    validateImageFiles
} from "./imageTools.js";
import { convertColor, getContrastRatio } from "./colorTools.js";
import * as pdfjsLib from "pdfjs-dist/build/pdf.mjs";
import {
    MAX_PDF_BATCH_BYTES,
    buildPdfFromPages,
    extractPdfPages,
    formatPdfBytes,
    loadPdfDocument,
    parsePageRanges,
    readPdfFile,
    validatePdfFiles
} from "./pdfTools.js";
import {
    generatePassphrase,
    generatePassword
} from "./passwordTools.js";
import {
    compareSha256,
    formatBytes,
    hashFileSha256,
    MAX_HASH_FILE_BYTES
} from "./hashTools.js";
import { buildQrPayload, createQrSvg } from "./qrTools.js";
import { convertUnit, UNIT_DEFINITIONS } from "./unitConverter.js";
import { encodeUrlValue, inspectUrlQuery } from "./urlTools.js";
import {
    getTimestampFormats,
    parseTimestampInput
} from "./timestampTools.js";

pdfjsLib.GlobalWorkerOptions.workerSrc = "/pdf.worker.mjs";

const MAX_FILE_BYTES = 100 * 1024 * 1024;
const MAX_GUEST_FILE_BYTES = 25 * 1024 * 1024;
const accountCta = document.getElementById("accountCta");
const accountMenu = document.getElementById("accountMenu");
const authForm = document.getElementById("authForm");
const accountBar = document.getElementById("accountBar");
const accountEmail = document.getElementById("accountEmail");
const authMessage = document.getElementById("authMessage");
const shareLoginPrompt = document.getElementById("shareLoginPrompt");
const shareWorkspace = document.getElementById("shareWorkspace");
const recentLinksContainer = document.getElementById("recentLinks");
const shareToken = new URLSearchParams(window.location.search).get("share");
let signedInUser = null;

const themeModes = ["light", "dark", "system"];
const themeSwitcher = document.getElementById("themeSwitcher");
const themeMenu = document.getElementById("themeMenu");
const themeMenuButton = document.getElementById("themeMenuButton");
const themeToggle = document.getElementById("themeToggle");
const themeChoices = Array.from(document.querySelectorAll(".themeChoice"));
const systemColorScheme = window.matchMedia("(prefers-color-scheme: dark)");
let themePreference = "light";
let themeOpenTimer;
let themeCloseTimer;

function applyTheme(mode) {
    const activeTheme = mode === "system"
        ? (systemColorScheme.matches ? "dark" : "light")
        : mode;

    document.documentElement.dataset.theme = activeTheme;
    themeToggle.setAttribute("aria-pressed", String(activeTheme === "dark"));
    themeToggle.setAttribute(
        "aria-label",
        `Switch to ${activeTheme === "dark" ? "light" : "dark"} mode`
    );
    themeChoices.forEach(choice => {
        choice.setAttribute("aria-checked", String(choice.dataset.themeChoice === mode));
    });

    const themeColor = document.querySelector('meta[name="theme-color"]');
    if (themeColor) {
        themeColor.content = activeTheme === "dark" ? "#090d14" : "#f6f8fc";
    }
}

function setThemePreference(mode, persist = true) {
    if (!themeModes.includes(mode)) {
        return;
    }

    themePreference = mode;
    if (persist) {
        try {
            localStorage.setItem("tinyweb-theme", mode);
        } catch (err) {
            console.error("Could not save theme preference", err);
        }
    }
    applyTheme(mode);
}

try {
    const savedTheme = localStorage.getItem("tinyweb-theme");
    if (themeModes.includes(savedTheme)) {
        themePreference = savedTheme;
    }
} catch (err) {
    console.error("Could not read theme preference", err);
}
setThemePreference(themePreference, false);

function setThemeMenuOpen(isOpen) {
    clearTimeout(themeCloseTimer);
    themeSwitcher.classList.toggle("is-open", isOpen);
    themeMenu.hidden = !isOpen;
    themeMenuButton.setAttribute("aria-expanded", String(isOpen));
}

themeToggle.addEventListener("click", () => {
    const nextTheme = document.documentElement.dataset.theme === "dark" ? "light" : "dark";
    setThemePreference(nextTheme);
});

themeMenuButton.addEventListener("click", () => {
    setThemeMenuOpen(themeMenu.hidden);
});

themeChoices.forEach(choice => {
    choice.addEventListener("click", () => {
        setThemePreference(choice.dataset.themeChoice);
        setThemeMenuOpen(false);
    });
});

themeToggle.addEventListener("pointerenter", event => {
    if (event.pointerType !== "mouse") {
        return;
    }
    clearTimeout(themeCloseTimer);
    clearTimeout(themeOpenTimer);
    themeOpenTimer = setTimeout(() => setThemeMenuOpen(true), 2000);
});

themeToggle.addEventListener("pointerleave", () => clearTimeout(themeOpenTimer));

themeSwitcher.addEventListener("pointerleave", () => {
    clearTimeout(themeOpenTimer);
    themeCloseTimer = setTimeout(() => {
        if (!themeMenu.contains(document.activeElement)) {
            setThemeMenuOpen(false);
        }
    }, 180);
});

themeSwitcher.addEventListener("focusout", event => {
    if (!themeSwitcher.contains(event.relatedTarget)) {
        setThemeMenuOpen(false);
    }
});

themeSwitcher.addEventListener("keydown", event => {
    if (event.key === "Escape" && !themeMenu.hidden) {
        setThemeMenuOpen(false);
        themeMenuButton.focus();
        return;
    }

    const currentIndex = themeChoices.indexOf(document.activeElement);
    let nextIndex;
    if (event.key === "ArrowDown") {
        nextIndex = (currentIndex + 1 + themeChoices.length) % themeChoices.length;
    } else if (event.key === "ArrowUp") {
        nextIndex = (currentIndex - 1 + themeChoices.length) % themeChoices.length;
    } else if (event.key === "Home") {
        nextIndex = 0;
    } else if (event.key === "End") {
        nextIndex = themeChoices.length - 1;
    } else {
        return;
    }

    event.preventDefault();
    setThemeMenuOpen(true);
    themeChoices[nextIndex].focus();
});

document.addEventListener("pointerdown", event => {
    if (!themeSwitcher.contains(event.target)) {
        setThemeMenuOpen(false);
    }
});

systemColorScheme.addEventListener("change", () => {
    if (themePreference === "system") {
        applyTheme(themePreference);
    }
});



function initializeCustomCursor() {
    const finePointer = window.matchMedia("(hover: hover) and (pointer: fine)");
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
    if (!finePointer.matches || reducedMotion.matches) {
        return;
    }

    const cursor = document.getElementById("customCursor");
    const dot = cursor.querySelector(".cursorDot");
    const trails = Array.from(cursor.querySelectorAll(".cursorTrail"));
    const trailPoints = trails.map(() => ({ x: 0, y: 0 }));
    let pointerX = 0;
    let pointerY = 0;
    let hasPointer = false;
    let animationFrame = 0;

    document.documentElement.classList.add("customCursorEnabled");

    function renderCursor() {
        animationFrame = 0;
        dot.style.transform = `translate3d(${pointerX}px, ${pointerY}px, 0) translate(-50%, -50%)`;

        let leaderX = pointerX;
        let leaderY = pointerY;
        let unsettled = false;
        trailPoints.forEach((point, index) => {
            point.x += (leaderX - point.x) * (index === 0 ? 0.3 : 0.34);
            point.y += (leaderY - point.y) * (index === 0 ? 0.3 : 0.34);
            trails[index].style.transform =
                `translate3d(${point.x}px, ${point.y}px, 0) translate(-50%, -50%)`;
            unsettled = unsettled
                || Math.abs(leaderX - point.x) > 0.5
                || Math.abs(leaderY - point.y) > 0.5;
            leaderX = point.x;
            leaderY = point.y;
        });

        if (unsettled) {
            animationFrame = requestAnimationFrame(renderCursor);
        }
    }

    document.addEventListener("pointermove", event => {
        if (event.pointerType === "touch") {
            return;
        }
        pointerX = event.clientX;
        pointerY = event.clientY;

        if (!hasPointer) {
            trailPoints.forEach(point => {
                point.x = pointerX;
                point.y = pointerY;
            });
            hasPointer = true;
        }

        cursor.classList.add("is-visible");
        const target = event.target instanceof Element ? event.target : null;
        cursor.classList.toggle(
            "is-interactive",
            Boolean(target?.closest("a, button, input, textarea, select, summary, [role='tab']"))
        );
        if (!animationFrame) {
            animationFrame = requestAnimationFrame(renderCursor);
        }
    });

    document.addEventListener("pointerdown", () => cursor.classList.add("is-pressed"));
    document.addEventListener("pointerup", () => cursor.classList.remove("is-pressed"));
    document.addEventListener("pointerout", event => {
        if (!event.relatedTarget) {
            cursor.classList.remove("is-visible");
        }
    });
    window.addEventListener("blur", () => cursor.classList.remove("is-visible"));
}

function initializeScrollReveals() {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches
        || !("IntersectionObserver" in window)) {
        return;
    }

    const motionStyles = ["lift", "slide", "soft"];
    document.documentElement.dataset.motionStyle =
        motionStyles[Math.floor(Math.random() * motionStyles.length)];
    document.documentElement.classList.add("has-reveal");

    const targets = document.querySelectorAll(
        ".heroCopy, .heroVisual, .toolSection > .sectionHeading, .toolTabs, .toolPanel, .panelIntro, .toolCard, .aboutSection > .sectionHeading, .featureCard, .footer"
    );
    const observer = new IntersectionObserver(entries => {
        entries.forEach(entry => {
            if (entry.isIntersecting) {
                entry.target.classList.add("is-visible");
                observer.unobserve(entry.target);
            }
        });
    }, { threshold: 0, rootMargin: "0px 0px -8% 0px" });

    targets.forEach((element, index) => {
        element.classList.add("reveal");
        element.style.setProperty("--reveal-delay", `${(index % 4) * 65}ms`);
        observer.observe(element);
    });
}

const toolTabs = Array.from(document.querySelectorAll(".toolTab"));

function activateToolTab(tab) {
    toolTabs.forEach(item => {
        const selected = item === tab;
        item.classList.toggle("active", selected);
        item.setAttribute("aria-selected", String(selected));
        item.tabIndex = selected ? 0 : -1;
    });

    document.querySelectorAll(".toolPanel").forEach(panel => {
        const selected = panel.id === tab.dataset.panel;
        panel.classList.toggle("hidden", !selected);
        panel.classList.toggle("active", selected);
    });
}

const initialToolTab = toolTabs.find(tab => tab.getAttribute("aria-selected") === "true");
if (initialToolTab) {
    activateToolTab(initialToolTab);
}

toolTabs.forEach(tab => {
    tab.addEventListener("click", () => activateToolTab(tab));
    tab.addEventListener("keydown", event => {
        const currentIndex = toolTabs.indexOf(tab);
        let nextIndex;
        if (event.key === "ArrowRight") {
            nextIndex = (currentIndex + 1) % toolTabs.length;
        } else if (event.key === "ArrowLeft") {
            nextIndex = (currentIndex - 1 + toolTabs.length) % toolTabs.length;
        } else if (event.key === "Home") {
            nextIndex = 0;
        } else if (event.key === "End") {
            nextIndex = toolTabs.length - 1;
        } else {
            return;
        }

        event.preventDefault();
        activateToolTab(toolTabs[nextIndex]);
        toolTabs[nextIndex].focus();
    });
});

const toolSearch = document.getElementById("toolSearch");
const toolCategories = document.getElementById("toolCategories");
const toolCatalogResults = document.getElementById("toolCatalogResults");
const toolCatalogEmpty = document.getElementById("toolCatalogEmpty");

getToolCategories().forEach((category, index) => {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "toolCategoryButton";
    button.textContent = category;
    button.dataset.category = category;
    button.setAttribute("aria-pressed", String(index === 0));
    button.addEventListener("click", () => {
        toolCategories.querySelectorAll(".toolCategoryButton").forEach(item => {
            item.setAttribute("aria-pressed", String(item === button));
        });
        renderToolCatalog();
    });
    toolCategories.appendChild(button);
});

function renderToolCatalog() {
    const selectedCategory = toolCategories.querySelector('[aria-pressed="true"]').dataset.category;
    const matches = filterToolCatalog(toolSearch.value, selectedCategory);
    toolCatalogResults.replaceChildren();

    matches.forEach(tool => {
        const entry = document.createElement("div");
        entry.className = "toolCatalogEntry";
        entry.setAttribute("role", "listitem");

        const button = document.createElement("button");
        button.type = "button";
        button.className = "toolCatalogItem";
        button.dataset.toolId = tool.id;

        const category = document.createElement("span");
        category.className = "toolCatalogCategory";
        category.textContent = tool.category;

        const name = document.createElement("strong");
        name.textContent = tool.name;

        const description = document.createElement("p");
        description.className = "toolCatalogDescription";
        description.textContent = tool.description;

        const processing = document.createElement("span");
        processing.className = "toolCatalogProcessing";
        processing.dataset.processing = tool.processing;
        processing.textContent = tool.processingLabel;

        button.append(category, name, description, processing);
        entry.appendChild(button);
        toolCatalogResults.appendChild(entry);
    });

    toolCatalogEmpty.hidden = matches.length > 0;
}

toolSearch.addEventListener("input", renderToolCatalog);
renderToolCatalog();

toolCatalogResults.addEventListener("click", event => {
    const button = event.target.closest("[data-tool-id]");
    if (!button) {
        return;
    }

    const tool = toolCatalog.find(item => item.id === button.dataset.toolId);
    let target = tool && document.querySelector(tool.route);
    if (target?.closest(".hidden:not(.toolPanel), [hidden]")) {
        target = target.closest(".toolCard")?.querySelector("select");
    }
    const panel = target && target.closest(".toolPanel");
    const tab = panel && toolTabs.find(item => item.dataset.panel === panel.id);
    if (!target || !tab) {
        console.error(`Tool catalog route is unavailable for ${button.dataset.toolId}.`);
        return;
    }

    activateToolTab(tab);
    target.focus({ preventScroll: true });
    target.scrollIntoView({
        block: "center",
        behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth"
    });
});

function openShareTools() {
    const shareTab = document.getElementById("shareTab");
    activateToolTab(shareTab);
    const picker = document.getElementById("fileInput");
    picker.focus({ preventScroll: true });
    picker.scrollIntoView({ block: "center" });
}

function setAccountMenuOpen(isOpen) {
    accountMenu.hidden = !isOpen;
    accountCta.setAttribute("aria-expanded", String(isOpen));
}

accountCta.addEventListener("click", () => {
    setAccountMenuOpen(accountMenu.hidden);
});

document.addEventListener("pointerdown", event => {
    if (!accountMenu.hidden
        && !accountMenu.contains(event.target)
        && !accountCta.contains(event.target)) {
        setAccountMenuOpen(false);
    }
});

document.addEventListener("keydown", event => {
    if (event.key === "Escape" && !accountMenu.hidden) {
        setAccountMenuOpen(false);
        accountCta.focus();
    }
});

accountMenu.addEventListener("focusout", event => {
    if (event.relatedTarget && !accountMenu.contains(event.relatedTarget) && event.relatedTarget !== accountCta) {
        setAccountMenuOpen(false);
    }
});

document.getElementById("shareCta").addEventListener("click", openShareTools);

function setStatus(element, message, isError = false) {
    element.textContent = message;
    element.classList.toggle("error", isError);
    element.classList.toggle("success", Boolean(message) && !isError);
}

async function apiRequest(url, options = {}) {
    const response = await fetch(url, {
        credentials: "same-origin",
        ...options
    });
    if (response.status === 204) {
        if (!response.ok) {
            throw new Error("Request failed");
        }
        return null;
    }

    const data = await response.json();
    if (!response.ok) {
        throw new Error(data.message || `Request failed (${response.status})`);
    }
    return data;
}

function updateAccount(user) {
    const signedIn = Boolean(user);
    signedInUser = user || null;
    authForm.hidden = signedIn;
    accountBar.hidden = !signedIn;
    shareWorkspace.hidden = false;
    shareLoginPrompt.hidden = signedIn;
    document.getElementById("mySharesSection").hidden = !signedIn;
    document.getElementById("fileShareHint").textContent = signedIn
        ? "Private storage · 100 MB maximum · expires automatically"
        : "No account needed for files up to 25 MB · sign in for files up to 100 MB";

    if (signedIn) {
        accountEmail.textContent = user.email;
        loadShares();
    } else {
        accountEmail.textContent = "";
        document.getElementById("myShares").replaceChildren();
    }
}

async function loadCurrentUser() {
    try {
        const data = await apiRequest("/api/auth/me");
        updateAccount(data.user);
    } catch (err) {
        if (err.message !== "Not signed in") {
            setStatus(authMessage, err.message, true);
        }
        updateAccount(null);
    }
}

async function authenticate(endpoint) {
    if (!authForm.reportValidity()) {
        return;
    }

    const email = document.getElementById("emailInput").value.trim();
    const password = document.getElementById("passwordInput").value;
    const authButtons = Array.from(authForm.querySelectorAll("button"));

    authButtons.forEach(button => { button.disabled = true; });
    setStatus(authMessage, endpoint.endsWith("register") ? "Creating account..." : "Signing in...");

    try {
        const data = await apiRequest(endpoint, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ email, password })
        });
        updateAccount(data.user);
        authForm.reset();
        setStatus(authMessage, endpoint.endsWith("register") ? "Account created." : "Signed in.");
    } catch (err) {
        setStatus(authMessage, err.message, true);
    } finally {
        authButtons.forEach(button => { button.disabled = false; });
    }
}

authForm.addEventListener("submit", event => {
    event.preventDefault();
    authenticate("/api/auth/login");
});

document.getElementById("registerBtn").addEventListener("click", () => {
    authenticate("/api/auth/register");
});

document.getElementById("logoutBtn").addEventListener("click", async () => {
    try {
        await apiRequest("/api/auth/logout", { method: "POST" });
        updateAccount(null);
        setStatus(authMessage, "Signed out.");
    } catch (err) {
        setStatus(authMessage, err.message, true);
    }
});

function getRecentLinks() {
    try {
        const links = JSON.parse(localStorage.getItem("recentLinks") || "[]");
        return Array.isArray(links)
            ? links.filter(link => link
                && typeof link.shortCode === "string"
                && typeof link.shortUrl === "string"
                && isHttpUrl(link.shortUrl))
            : [];
    } catch (err) {
        console.error("Could not read recent links from local storage", err);
        return [];
    }
}

function saveRecentLink(link) {
    const links = getRecentLinks().filter(item => item.shortCode !== link.shortCode);
    links.unshift({ shortCode: link.shortCode, shortUrl: link.shortUrl });

    try {
        localStorage.setItem("recentLinks", JSON.stringify(links.slice(0, 10)));
    } catch (err) {
        console.error("Could not save recent link to local storage", err);
    }
    renderRecentLinks();
}

function createButton(text, label, onClick) {
    const button = document.createElement("button");
    button.type = "button";
    button.textContent = text;
    button.setAttribute("aria-label", label);
    button.addEventListener("click", onClick);
    return button;
}

function isHttpUrl(value) {
    try {
        return ["http:", "https:"].includes(new URL(value, window.location.origin).protocol);
    } catch {
        return false;
    }
}

function renderRecentLinks() {
    const links = getRecentLinks();
    recentLinksContainer.replaceChildren();

    if (links.length === 0) {
        const emptyMessage = document.createElement("p");
        emptyMessage.textContent = "No recent links.";
        recentLinksContainer.appendChild(emptyMessage);
        return;
    }

    links.forEach(link => {
        const item = document.createElement("div");
        item.className = "recentItem";

        const anchor = document.createElement("a");
        anchor.href = link.shortUrl;
        anchor.target = "_blank";
        anchor.rel = "noopener noreferrer";
        anchor.textContent = link.shortCode;

        const actions = document.createElement("div");
        actions.className = "recentActions";
        const stats = document.createElement("p");
        stats.className = "recentStats";
        stats.hidden = true;
        stats.setAttribute("aria-live", "polite");

        actions.append(
            createButton("stats", "Show link stats", async () => {
                stats.hidden = false;
                stats.textContent = "Loading stats...";
                try {
                    const data = await apiRequest(`/stats/${encodeURIComponent(link.shortCode)}`);
                    stats.textContent = `${data.clicks} clicks · created ${new Date(data.createdAt).toLocaleDateString()}`;
                } catch (err) {
                    stats.textContent = err.message;
                }
            }),
            createButton("copy", "Copy short link", async event => {
                const button = event.currentTarget;
                try {
                    await navigator.clipboard.writeText(link.shortUrl);
                    button.textContent = "copied";
                } catch (err) {
                    console.error("Could not copy short link", err);
                    button.textContent = "copy failed";
                }
            }),
            createButton("remove", "Remove from recent links", () => {
                try {
                    const remaining = getRecentLinks().filter(item => item.shortCode !== link.shortCode);
                    localStorage.setItem("recentLinks", JSON.stringify(remaining));
                    renderRecentLinks();
                } catch (err) {
                    console.error("Could not remove recent link", err);
                }
            })
        );

        item.append(anchor, actions);
        recentLinksContainer.append(item, stats);
    });
}

document.getElementById("shortenBtn").addEventListener("click", async () => {
    const url = document.getElementById("urlInput").value.trim();
    const button = document.getElementById("shortenBtn");
    if (!url) {
        alert("Please enter a URL");
        return;
    }

    const originalLabel = [...button.childNodes];
    button.disabled = true;
    button.textContent = "Generating...";
    try {
        const data = await apiRequest("/shorten", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
                url,
                customCode: document.getElementById("customCode").value.trim(),
                expiry: document.getElementById("expiry").value
            })
        });

        const shortUrl = data.data.shortUrl;
        document.getElementById("result").classList.remove("hidden");
        const shortUrlAnchor = document.getElementById("shortUrl");
        shortUrlAnchor.textContent = shortUrl;
        shortUrlAnchor.href = shortUrl;

        const qrContainer = document.getElementById("qrcode");
        qrContainer.replaceChildren();
        const download = document.getElementById("downloadQR");
        try {
            new QRCode(qrContainer, { text: shortUrl, width: 180, height: 180 });
            download.hidden = false;
        } catch {
            qrContainer.textContent = "QR preview unavailable. You can still use your link.";
            download.hidden = true;
        }

        const copy = document.getElementById("copyBtn");
        copy.textContent = "Copy";
        copy.onclick = async () => {
            try {
                await copyText(shortUrl);
                copy.textContent = "Copied";
            } catch {
                copy.textContent = "Copy failed";
            }
        };
        document.getElementById("openBtn").onclick = () => {
            window.open(shortUrl, "_blank", "noopener,noreferrer");
        };
        download.onclick = () => {
            downloadQrImage(qrContainer, "tinyweb-qr.png");
        };

        saveRecentLink(data.data);
    } catch (err) {
        alert(err.message);
    } finally {
        button.disabled = false;
        button.replaceChildren(...originalLabel);
    }
});

function downloadQrImage(container, fileName) {
    const image = container.querySelector("img");
    if (!image) {
        return false;
    }

    const link = document.createElement("a");
    link.href = image.src;
    link.download = fileName;
    link.click();
    return true;
}

const fileInput = document.getElementById("fileInput");
const fileStatus = document.getElementById("fileStatus");
let droppedFile = null;

fileInput.addEventListener("change", () => {
    droppedFile = null;
    const file = getFilesFromInput(fileInput)[0];
    setStatus(
        fileStatus,
        file ? `${file.name} (${formatFileSize(file.size)}) selected. Click Upload and share to upload it.` : ""
    );
});

bindFileDropZone(document.getElementById("fileDropZone"), files => {
    droppedFile = files[0];
    fileInput.value = "";
    const size = formatFileSize(droppedFile.size);
    const selection = `${droppedFile.name} (${size}) selected. Click Upload and share to upload it.`;
    setStatus(fileStatus, files.length > 1 ? `First file selected. ${selection}` : selection);
});

document.getElementById("uploadFileBtn").addEventListener("click", async () => {
    const file = droppedFile || getFilesFromInput(fileInput)[0];
    const status = fileStatus;
    const progress = document.getElementById("uploadProgress");
    const button = document.getElementById("uploadFileBtn");
    const fileLimit = signedInUser ? MAX_FILE_BYTES : MAX_GUEST_FILE_BYTES;

    if (!file) {
        setStatus(status, "Choose a file first.", true);
        return;
    }
    if (file.size > fileLimit) {
        setStatus(status, `Files must be ${signedInUser ? 100 : 25} MB or smaller.`, true);
        return;
    }

    button.disabled = true;
    progress.classList.remove("hidden");
    progress.value = 0;
    setStatus(status, "Preparing secure upload...");
    try {
        const blob = await upload(`uploads/${crypto.randomUUID()}`, file, {
            access: "private",
            handleUploadUrl: "/api/uploads",
            clientPayload: JSON.stringify({
                fileName: file.name,
                expiryDays: Number(document.getElementById("fileExpiry").value)
            }),
            multipart: file.size > 4_500_000,
            onUploadProgress: ({ percentage }) => {
                progress.value = percentage;
                setStatus(status, `Uploading ${Math.round(percentage)}%...`);
            }
        });

        setStatus(status, "Finalizing share...");
        const data = await apiRequest("/api/shares/complete-upload", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ pathname: blob.pathname })
        });

        setStatus(status, "File share created.");
        if (signedInUser) {
            await loadShares();
        }
        await copyShareLink(data.share.shareUrl, status);
        fileInput.value = "";
        droppedFile = null;
    } catch (err) {
        setStatus(status, err.message, true);
    } finally {
        button.disabled = false;
        progress.classList.add("hidden");
    }
});

document.getElementById("createClipboardBtn").addEventListener("click", async () => {
    const status = document.getElementById("clipboardStatus");
    const content = document.getElementById("clipboardInput").value;
    if (!content.trim()) {
        setStatus(status, "Add some text to share first.", true);
        return;
    }

    try {
        const data = await apiRequest("/api/shares/paste", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
                content,
                expiryDays: Number(document.getElementById("clipboardExpiry").value)
            })
        });

        document.getElementById("clipboardCode").textContent = data.share.code;
        document.getElementById("clipboardCreated").classList.remove("hidden");
        document.getElementById("clipboardInput").value = "";
        if (signedInUser) {
            await loadShares();
        }
        setStatus(status, "Share code created. It expires automatically.");
    } catch (err) {
        setStatus(status, err.message, true);
    }
});

document.getElementById("copyClipboardCode").addEventListener("click", async () => {
    const code = document.getElementById("clipboardCode").textContent;
    try {
        await navigator.clipboard.writeText(code);
        setStatus(document.getElementById("clipboardStatus"), "Share code copied.");
    } catch (err) {
        console.error("Could not copy clipboard share code", err);
        setStatus(document.getElementById("clipboardStatus"), `Share code: ${code}`);
    }
});

document.getElementById("lookupClipboardBtn").addEventListener("click", async () => {
    const codeInput = document.getElementById("clipboardLookupCode");
    const code = codeInput.value.trim().toUpperCase();
    const result = document.getElementById("clipboardResult");
    const copyButton = document.getElementById("copyReceivedClipboard");
    const status = document.getElementById("clipboardStatus");
    result.classList.add("hidden");
    copyButton.classList.add("hidden");

    if (!/^[2-9A-HJ-NP-Z]{8}$/.test(code)) {
        setStatus(status, "Enter a valid 8-character share code.", true);
        return;
    }

    try {
        const data = await apiRequest(`/api/clipboard/${encodeURIComponent(code)}`);
        result.textContent = data.content;
        result.classList.remove("hidden");
        copyButton.classList.remove("hidden");
        setStatus(status, `Clipboard loaded. Expires ${new Date(data.expiresAt).toLocaleString()}.`);
    } catch (err) {
        setStatus(status, err.message, true);
    }
});

document.getElementById("copyReceivedClipboard").addEventListener("click", async () => {
    try {
        await navigator.clipboard.writeText(document.getElementById("clipboardResult").textContent);
        setStatus(document.getElementById("clipboardStatus"), "Shared text copied.");
    } catch (err) {
        console.error("Could not copy shared clipboard text", err);
        setStatus(document.getElementById("clipboardStatus"), "Could not access the clipboard.", true);
    }
});

async function copyShareLink(shareUrl, status) {
    try {
        await navigator.clipboard.writeText(shareUrl);
        setStatus(status, "Share link copied to clipboard.");
    } catch (err) {
        console.error("Could not copy share link", err);
        setStatus(status, `Share link created: ${shareUrl}`);
    }
}

async function loadShares() {
    const container = document.getElementById("myShares");
    container.replaceChildren();

    try {
        const data = await apiRequest("/api/shares");
        if (data.shares.length === 0) {
            const emptyMessage = document.createElement("p");
            emptyMessage.textContent = "No active shares yet.";
            container.appendChild(emptyMessage);
            return;
        }

        data.shares.forEach(share => {
            const item = document.createElement("article");
            item.className = "shareItem";

            const name = document.createElement("strong");
            name.textContent = share.title || share.fileName || "Shared text";
            const expiryText = document.createElement("span");
            expiryText.textContent = `Expires ${new Date(share.expiresAt).toLocaleString()}`;

            const link = document.createElement("a");
            link.href = share.shareUrl;
            link.textContent = share.shareUrl;
            link.rel = "noopener noreferrer";

            const copyButton = createButton("copy link", "Copy share link", async event => {
                const button = event.currentTarget;
                try {
                    await navigator.clipboard.writeText(share.shareUrl);
                    button.textContent = "copied";
                } catch (err) {
                    console.error("Could not copy share link", err);
                }
            });
            const deleteButton = createButton("delete", "Delete share", async event => {
                const button = event.currentTarget;
                if (!window.confirm("Delete this share and its stored file?")) {
                    return;
                }
                button.disabled = true;
                try {
                    await apiRequest(`/api/shares/${encodeURIComponent(share.id)}`, { method: "DELETE" });
                    await loadShares();
                } catch (err) {
                    button.disabled = false;
                    setStatus(authMessage, err.message, true);
                }
            });

            const actions = document.createElement("div");
            actions.className = "buttonRow";
            actions.append(copyButton, deleteButton);
            item.append(name, expiryText, link, actions);
            container.appendChild(item);
        });
    } catch (err) {
        const message = document.createElement("p");
        message.className = "statusMessage error";
        message.textContent = err.message;
        container.appendChild(message);
    }
}

function bindLiveTextTool(name, render) {
    const input = document.getElementById(name + "Input");
    const status = document.getElementById(name + "Status");
    const copy = document.getElementById(name + "Copy");
    const download = document.getElementById(name + "Download");
    const options = input.closest(".toolCard").querySelectorAll("select, input[type=checkbox]");
    let result = "";
    let timer;

    function update() {
        clearTimeout(timer);
        result = render(input.value);
        copy.disabled = download.disabled = !result;
        setStatus(status, input.value && !result ? "No text remains with these settings." : "");
    }

    input.addEventListener("input", () => {
        if (input.value.length < 5000) return update();
        clearTimeout(timer);
        copy.disabled = download.disabled = true;
        setStatus(status, "Updating…");
        timer = setTimeout(update, 150);
    });
    options.forEach(option => option.addEventListener("change", update));
    copy.addEventListener("click", async () => {
        const snapshot = result;
        try {
            await copyText(snapshot);
            if (snapshot === result) setStatus(status, "Copied to clipboard.");
        } catch (error) {
            setStatus(status, error.message, true);
        }
    });
    download.addEventListener("click", () => {
        try {
            downloadBlob(new Blob([result], { type: "text/plain;charset=utf-8" }), "tinyweb-" + name + ".txt");
            setStatus(status, "Download started.");
        } catch (error) {
            setStatus(status, error.message, true);
        }
    });
    document.getElementById(name + "Reset").addEventListener("click", () => {
        resetTextTool({ inputs: [input] });
        options.forEach(option => {
            if (option.type === "checkbox") option.checked = option.defaultChecked;
            else option.selectedIndex = 0;
        });
        update();
        input.focus();
    });
    update();
}

document.getElementById("readingSpeed").textContent = WORDS_PER_MINUTE;
bindLiveTextTool("counter", text => {
    const { words, characters, sentences, readingTime } = countText(text);
    document.getElementById("countWords").textContent = words;
    document.getElementById("countCharacters").textContent = characters;
    document.getElementById("countSentences").textContent = sentences;
    document.getElementById("countTime").textContent = readingTime;
    return text ? [
        "Words: " + words, "Characters: " + characters,
        "Sentences: " + sentences, "Reading time: " + readingTime
    ].join("\n") : "";
});

bindLiveTextTool("cleaner", text => {
    const cleaned = cleanText(text, {
        trim: document.getElementById("trimLines").checked,
        normalize: document.getElementById("normalizeSpaces").checked,
        removeEmpty: document.getElementById("removeEmpty").checked,
        deduplicate: document.getElementById("deduplicateLines").checked,
        letterCase: document.getElementById("letterCase").value,
        order: document.getElementById("lineOrder").value
    });
    document.getElementById("cleanerOutput").value = cleaned;
    return cleaned;
});

document.getElementById("encodeBase64Btn").addEventListener("click", () => {
    const input = document.getElementById("base64Input").value;
    const output = document.getElementById("base64Output");
    output.value = "";
    const bytes = new TextEncoder().encode(input);
    let binary = "";
    bytes.forEach(byte => { binary += String.fromCharCode(byte); });
    output.value = btoa(binary);
    setStatus(document.getElementById("base64Status"), "Text encoded.");
});

document.getElementById("decodeBase64Btn").addEventListener("click", () => {
    const output = document.getElementById("base64Output");
    output.value = "";
    try {
        const input = document.getElementById("base64Input").value.replace(/\s+/g, "");
        const binary = atob(input);
        const bytes = Uint8Array.from(binary, char => char.charCodeAt(0));
        output.value = new TextDecoder("utf-8", { fatal: true }).decode(bytes);
        setStatus(document.getElementById("base64Status"), "Base64 decoded.");
    } catch {
        setStatus(document.getElementById("base64Status"), "Input is not valid UTF-8 Base64.", true);
    }
});

document.getElementById("copyBase64Output").addEventListener("click", async () => {
    const output = document.getElementById("base64Output").value;
    const status = document.getElementById("base64Status");
    if (!output) {
        setStatus(status, "Create an output first.", true);
        return;
    }

    try {
        await copyText(output);
        setStatus(status, "Output copied.");
    } catch (err) {
        setStatus(status, err.message, true);
    }
});

document.getElementById("downloadBase64Output").addEventListener("click", () => {
    const output = document.getElementById("base64Output").value;
    const status = document.getElementById("base64Status");
    if (!output) {
        setStatus(status, "Create an output first.", true);
        return;
    }

    try {
        downloadBlob(new Blob([output], { type: "text/plain;charset=utf-8" }), "tinyweb-base64.txt");
        setStatus(status, "Output downloaded.");
    } catch (err) {
        setStatus(status, err.message, true);
    }
});

document.getElementById("resetBase64Tool").addEventListener("click", () => {
    resetTextTool({
        inputs: [document.getElementById("base64Input")],
        outputs: [document.getElementById("base64Output")],
        statusElements: [document.getElementById("base64Status")]
    });
});

function runJsonFormatter(compact) {
    const input = document.getElementById("jsonInput").value;
    const output = document.getElementById("jsonOutput");
    const status = document.getElementById("jsonStatus");
    const selectedIndent = document.getElementById("jsonIndent").value;
    const indent = selectedIndent === "tab" ? "\t" : Number(selectedIndent);
    output.value = "";

    try {
        output.value = formatJson(input, { compact, indent });
        setStatus(status, compact ? "JSON minified." : "JSON formatted.");
    } catch (err) {
        setStatus(status, err.message, true);
    }
}

document.getElementById("formatJsonBtn").addEventListener("click", () => runJsonFormatter(false));
document.getElementById("minifyJsonBtn").addEventListener("click", () => runJsonFormatter(true));

document.getElementById("copyJsonOutput").addEventListener("click", async () => {
    const output = document.getElementById("jsonOutput").value;
    const status = document.getElementById("jsonStatus");
    if (!output) {
        setStatus(status, "Format JSON first.", true);
        return;
    }

    try {
        await copyText(output);
        setStatus(status, "Output copied.");
    } catch (err) {
        setStatus(status, err.message, true);
    }
});

document.getElementById("downloadJsonOutput").addEventListener("click", () => {
    const output = document.getElementById("jsonOutput").value;
    const status = document.getElementById("jsonStatus");
    if (!output) {
        setStatus(status, "Format JSON first.", true);
        return;
    }

    try {
        downloadBlob(new Blob([output], { type: "application/json;charset=utf-8" }), "tinyweb-json.json");
        setStatus(status, "Output downloaded.");
    } catch (err) {
        setStatus(status, err.message, true);
    }
});

document.getElementById("resetJsonTool").addEventListener("click", () => {
    resetTextTool({
        inputs: [document.getElementById("jsonInput")],
        outputs: [document.getElementById("jsonOutput")],
        statusElements: [document.getElementById("jsonStatus")]
    });
    document.getElementById("jsonIndent").value = "2";
});

const csvDirection = document.getElementById("csvDirection");
const csvInput = document.getElementById("csvInput");
const csvOutput = document.getElementById("csvOutput");
const csvHasHeader = document.getElementById("csvHasHeader");
const csvPreview = document.getElementById("csvPreview");
const csvStatus = document.getElementById("csvStatus");

function updateCsvDirection() {
    const csvToJsonMode = csvDirection.value === "csv-json";
    document.getElementById("csvHeaderLabel").textContent = csvToJsonMode
        ? "First CSV row contains headers"
        : "Include column names in CSV output";
    document.getElementById("convertCsvBtn").textContent = csvToJsonMode ? "Convert to JSON" : "Convert to CSV";
    csvInput.placeholder = csvToJsonMode ? "Paste CSV data..." : "Paste a JSON array of objects or arrays...";
    csvOutput.placeholder = csvToJsonMode ? "Converted JSON appears here..." : "Converted CSV appears here...";
}

function renderCsvPreview(headers, rows, rowCount) {
    csvPreview.replaceChildren();

    const table = document.createElement("table");
    const caption = document.createElement("caption");
    const shownCount = Math.min(rows.length, 8);
    caption.textContent = `Preview: ${shownCount} of ${rowCount} rows`;
    table.appendChild(caption);

    const head = document.createElement("thead");
    const headerRow = document.createElement("tr");
    headers.forEach(value => {
        const cell = document.createElement("th");
        cell.scope = "col";
        cell.textContent = value;
        headerRow.appendChild(cell);
    });
    head.appendChild(headerRow);
    table.appendChild(head);

    const body = document.createElement("tbody");
    rows.slice(0, 8).forEach(row => {
        const tableRow = document.createElement("tr");
        row.forEach(value => {
            const cell = document.createElement("td");
            cell.textContent = value === null || value === undefined
                ? ""
                : typeof value === "object" ? JSON.stringify(value) : String(value);
            tableRow.appendChild(cell);
        });
        body.appendChild(tableRow);
    });
    table.appendChild(body);
    csvPreview.appendChild(table);
}

function runCsvConversion() {
    const delimiter = document.getElementById("csvDelimiter").value;
    const hasHeader = csvHasHeader.checked;
    csvOutput.value = "";
    csvPreview.replaceChildren();

    try {
        if (csvDirection.value === "csv-json") {
            const records = csvToJson(csvInput.value, { delimiter, hasHeader });
            csvOutput.value = JSON.stringify(records, null, 2);
            const headers = records.length > 0
                ? [...new Set(records.flatMap(record => Object.keys(record)))]
                : hasHeader ? parseCsv(csvInput.value, delimiter)[0] : [];
            renderCsvPreview(
                headers,
                records.map(record => headers.map(header => record[header])),
                records.length
            );
            setStatus(csvStatus, `Converted ${records.length} ${records.length === 1 ? "row" : "rows"} to JSON.`);
            return;
        }

        const csv = jsonToCsv(csvInput.value, { delimiter, includeHeader: hasHeader });
        const parsedRows = parseCsv(csv, delimiter);
        const headers = hasHeader ? parsedRows[0] : parsedRows[0].map((_, index) => `column${index + 1}`);
        const dataRows = hasHeader ? parsedRows.slice(1) : parsedRows;
        csvOutput.value = csv;
        renderCsvPreview(headers, dataRows, dataRows.length);
        setStatus(csvStatus, `Converted ${dataRows.length} ${dataRows.length === 1 ? "row" : "rows"} to CSV.`);
    } catch (err) {
        setStatus(csvStatus, err.message, true);
    }
}

csvDirection.addEventListener("change", updateCsvDirection);
document.getElementById("convertCsvBtn").addEventListener("click", runCsvConversion);
document.getElementById("copyCsvOutput").addEventListener("click", async () => {
    if (!csvOutput.value) {
        setStatus(csvStatus, "Convert data first.", true);
        return;
    }

    try {
        await copyText(csvOutput.value);
        setStatus(csvStatus, "Output copied.");
    } catch (err) {
        setStatus(csvStatus, err.message, true);
    }
});
document.getElementById("downloadCsvOutput").addEventListener("click", () => {
    if (!csvOutput.value) {
        setStatus(csvStatus, "Convert data first.", true);
        return;
    }

    const csvToJsonMode = csvDirection.value === "csv-json";
    const extension = csvToJsonMode ? "json" : "csv";
    const mimeType = csvToJsonMode ? "application/json;charset=utf-8" : "text/csv;charset=utf-8";
    try {
        downloadBlob(new Blob([csvOutput.value], { type: mimeType }), `tinyweb-converted.${extension}`);
        setStatus(csvStatus, "Output downloaded.");
    } catch (err) {
        setStatus(csvStatus, err.message, true);
    }
});
document.getElementById("resetCsvTool").addEventListener("click", () => {
    resetTextTool({
        inputs: [csvInput],
        outputs: [csvOutput],
        statusElements: [csvStatus]
    });
    csvPreview.replaceChildren();
    csvDirection.value = "csv-json";
    document.getElementById("csvDelimiter").value = ",";
    csvHasHeader.checked = true;
    updateCsvDirection();
});
updateCsvDirection();

const imageBatches = new Map();

function clearImageBatch(batchId, resultsElementId, zipButtonId) {
    const batch = imageBatches.get(batchId);
    if (batch) {
        batch.urls.forEach(url => url.revoke());
    }
    imageBatches.set(batchId, { urls: [], files: [] });
    document.getElementById(resultsElementId).replaceChildren();
    document.getElementById(zipButtonId).classList.add("hidden");
}

function createImagePreview(image, caption, urls) {
    const figure = document.createElement("figure");
    const previewUrl = createObjectUrl(image);
    urls.push(previewUrl);

    const element = document.createElement("img");
    element.src = previewUrl.value;
    element.alt = caption;
    element.loading = "lazy";

    const label = document.createElement("figcaption");
    label.textContent = caption;
    figure.append(element, label);
    return figure;
}

function createImageResult(file, result, filename, urls, { targetMet = true } = {}) {
    const card = document.createElement("article");
    card.className = "imageResult";
    const title = document.createElement("strong");
    title.textContent = filename;

    const previews = document.createElement("div");
    previews.className = "imageResultPreviews";
    previews.append(
        createImagePreview(file, `Original · ${formatImageBytes(file.size)}`, urls),
        createImagePreview(result.blob, `Output · ${formatImageBytes(result.blob.size)}`, urls)
    );

    const meta = document.createElement("span");
    meta.className = "imageResultMeta";
    const difference = file.size > 0
        ? Math.round((1 - result.blob.size / file.size) * 100)
        : 0;
    const sizeChange = difference > 0
        ? `${difference}% smaller`
        : difference < 0 ? `${Math.abs(difference)}% larger` : "same file size";
    const dimensions = `${file.name} · ${result.width} × ${result.height}px · ${sizeChange}`;
    meta.textContent = targetMet ? dimensions : `${dimensions} · target size not reached`;

    const download = document.createElement("button");
    download.type = "button";
    download.className = "secondaryButton";
    download.textContent = "Download";
    download.addEventListener("click", () => {
        try {
            downloadBlob(result.blob, filename);
        } catch (error) {
            console.error("Could not download processed image", error);
        }
    });

    const actions = document.createElement("div");
    actions.className = "buttonRow";
    actions.appendChild(download);
    card.append(title, previews, meta, actions);
    return card;
}

function createImageError(file, error) {
    const card = document.createElement("article");
    card.className = "imageResult";
    const title = document.createElement("strong");
    title.textContent = file.name;
    const message = document.createElement("p");
    message.className = "statusMessage error";
    message.textContent = error.message;
    card.append(title, message);
    return card;
}

async function runImageBatch({
    batchId,
    fileInputId,
    resultsElementId,
    statusElementId,
    zipButtonId,
    format,
    quality,
    maxBytes = 0,
    background = "#ffffff",
    suffix
}) {
    const fileInput = document.getElementById(fileInputId);
    const results = document.getElementById(resultsElementId);
    const status = document.getElementById(statusElementId);
    const button = batchId === "compressor"
        ? document.getElementById("compressImagesBtn")
        : document.getElementById("convertImagesBtn");

    clearImageBatch(batchId, resultsElementId, zipButtonId);
    let files;
    try {
        files = validateImageFiles(getFilesFromInput(fileInput));
        if (files.reduce((total, file) => total + file.size, 0) > MAX_IMAGE_BATCH_BYTES) {
            throw new Error(`The selected images must total no more than ${formatImageBytes(MAX_IMAGE_BATCH_BYTES)}.`);
        }
    } catch (error) {
        setStatus(status, error.message, true);
        return;
    }

    button.disabled = true;
    setStatus(status, `Processing ${files.length} ${files.length === 1 ? "image" : "images"} locally...`);
    const batch = { urls: [], files: [] };
    const nameCounts = new Map();
    let failed = 0;
    let outputSize = 0;

    try {
        for (let index = 0; index < files.length; index += 1) {
            const file = files[index];
            setStatus(status, `Processing image ${index + 1} of ${files.length} locally...`);
            try {
                const result = await processImageFile(file, {
                    format,
                    quality,
                    maxBytes,
                    background
                });
                if (outputSize + result.blob.size > MAX_IMAGE_OUTPUT_BATCH_BYTES) {
                    throw new Error(`Processed images may total no more than ${formatImageBytes(MAX_IMAGE_OUTPUT_BATCH_BYTES)} per batch.`);
                }
                outputSize += result.blob.size;
                const baseName = getImageOutputName(file.name, format, suffix);
                const duplicateIndex = (nameCounts.get(baseName) || 0) + 1;
                nameCounts.set(baseName, duplicateIndex);
                const filename = duplicateIndex === 1
                    ? baseName
                    : baseName.replace(/(\.[^.]+)$/, `-${duplicateIndex}$1`);
                results.appendChild(createImageResult(file, result, filename, batch.urls, {
                    targetMet: result.targetMet
                }));
                batch.files.push({ name: filename, blob: result.blob });
            } catch (error) {
                failed += 1;
                results.appendChild(createImageError(file, error));
            }
        }

        imageBatches.set(batchId, batch);
        if (batch.files.length > 0) {
            document.getElementById(zipButtonId).classList.remove("hidden");
        }
        const summary = `${batch.files.length} of ${files.length} images processed.`;
        setStatus(status, failed > 0 ? `${summary} ${failed} could not be processed.` : summary, failed > 0);
    } catch (error) {
        batch.urls.forEach(url => url.revoke());
        imageBatches.set(batchId, { urls: [], files: [] });
        setStatus(status, error.message, true);
    } finally {
        button.disabled = false;
    }
}

async function downloadImageBatch(batchId, statusElementId) {
    const batch = imageBatches.get(batchId);
    const status = document.getElementById(statusElementId);
    if (!batch || batch.files.length === 0) {
        setStatus(status, "Process at least one image first.", true);
        return;
    }

    try {
        const archive = await createZipBlob(batch.files);
        downloadBlob(archive, `tinyweb-${batchId}-images.zip`);
        setStatus(status, `${batch.files.length} images downloaded as a ZIP archive.`);
    } catch (error) {
        setStatus(status, error.message, true);
    }
}

const compressorQuality = document.getElementById("compressorQuality");
function updateCompressorOptions() {
    const isPng = document.getElementById("compressorFormat").value === "png";
    compressorQuality.disabled = isPng;
    document.getElementById("compressorUseTarget").disabled = isPng;
    if (isPng && document.getElementById("compressorUseTarget").checked) {
        document.getElementById("compressorUseTarget").checked = false;
        document.getElementById("compressorTarget").disabled = true;
        setStatus(document.getElementById("compressorStatus"), "PNG is lossless; quality and target-size controls do not apply.");
    }
}
compressorQuality.addEventListener("input", () => {
    document.getElementById("compressorQualityValue").value = `${compressorQuality.value}%`;
});
document.getElementById("compressorFormat").addEventListener("change", updateCompressorOptions);
document.getElementById("compressorUseTarget").addEventListener("change", event => {
    document.getElementById("compressorTarget").disabled = !event.currentTarget.checked;
});
document.getElementById("compressImagesBtn").addEventListener("click", async () => {
    const targetEnabled = document.getElementById("compressorUseTarget").checked;
    const targetKb = Number(document.getElementById("compressorTarget").value);
    if (targetEnabled && (!Number.isInteger(targetKb) || targetKb < 10 || targetKb > 20000)) {
        setStatus(document.getElementById("compressorStatus"), "Target size must be from 10 to 20,000 KB.", true);
        return;
    }

    await runImageBatch({
        batchId: "compressor",
        fileInputId: "compressorFiles",
        resultsElementId: "compressorResults",
        statusElementId: "compressorStatus",
        zipButtonId: "downloadCompressedBatch",
        format: document.getElementById("compressorFormat").value,
        quality: Number(compressorQuality.value) / 100,
        maxBytes: targetEnabled ? targetKb * 1024 : 0,
        suffix: "compressed"
    });
});
document.getElementById("downloadCompressedBatch").addEventListener("click", () => {
    downloadImageBatch("compressor", "compressorStatus");
});
document.getElementById("resetCompressor").addEventListener("click", () => {
    clearImageBatch("compressor", "compressorResults", "downloadCompressedBatch");
    document.getElementById("compressorFiles").value = "";
    document.getElementById("compressorFormat").value = "webp";
    compressorQuality.value = "82";
    document.getElementById("compressorQualityValue").value = "82%";
    document.getElementById("compressorUseTarget").checked = false;
    document.getElementById("compressorTarget").value = "500";
    document.getElementById("compressorTarget").disabled = true;
    updateCompressorOptions();
    setStatus(document.getElementById("compressorStatus"), "");
});

const converterQuality = document.getElementById("converterQuality");
function updateConverterOptions() {
    document.getElementById("converterBackground").disabled = document.getElementById("converterFormat").value !== "jpeg";
    converterQuality.disabled = document.getElementById("converterFormat").value === "png";
}
converterQuality.addEventListener("input", () => {
    document.getElementById("converterQualityValue").value = `${converterQuality.value}%`;
});
document.getElementById("converterFormat").addEventListener("change", updateConverterOptions);
document.getElementById("convertImagesBtn").addEventListener("click", async () => {
    await runImageBatch({
        batchId: "converter",
        fileInputId: "converterFiles",
        resultsElementId: "converterResults",
        statusElementId: "converterStatus",
        zipButtonId: "downloadConvertedBatch",
        format: document.getElementById("converterFormat").value,
        quality: Number(converterQuality.value) / 100,
        background: document.getElementById("converterBackground").value,
        suffix: "converted"
    });
});
document.getElementById("downloadConvertedBatch").addEventListener("click", () => {
    downloadImageBatch("converter", "converterStatus");
});
document.getElementById("resetConverter").addEventListener("click", () => {
    clearImageBatch("converter", "converterResults", "downloadConvertedBatch");
    document.getElementById("converterFiles").value = "";
    document.getElementById("converterFormat").value = "webp";
    converterQuality.value = "90";
    document.getElementById("converterQualityValue").value = "90%";
    document.getElementById("converterBackground").value = "#ffffff";
    updateConverterOptions();
    setStatus(document.getElementById("converterStatus"), "");
});
updateCompressorOptions();
updateConverterOptions();

const MAX_PDF_PAGES_PER_BATCH = 500;
const mergePdfDocumentsElement = document.getElementById("mergePdfDocuments");
const splitPdfPagesElement = document.getElementById("splitPdfPages");
let mergePdfDocuments = [];
let splitPdfDocument = null;
const pdfThumbnailJobs = new WeakMap();
const pdfThumbnailObserver = typeof IntersectionObserver === "function"
    ? new IntersectionObserver(entries => {
        entries.forEach(entry => {
            if (!entry.isIntersecting) {
                return;
            }
            pdfThumbnailObserver.unobserve(entry.target);
            const render = pdfThumbnailJobs.get(entry.target);
            if (render) {
                void render();
            }
        });
    }, { rootMargin: "350px" })
    : null;

function clearPdfPageList(element) {
    element.querySelectorAll(".pdfPageCanvas").forEach(canvas => {
        if (pdfThumbnailObserver) {
            pdfThumbnailObserver.unobserve(canvas);
        }
    });
    element.replaceChildren();
}

function destroyPdfDocument(documentData) {
    if (documentData && documentData.pdfjsDocument) {
        void documentData.pdfjsDocument.destroy().catch(error => {
            console.error("Could not release PDF preview resources", error);
        });
    }
}

function queuePdfThumbnail(canvas, status, pdfDocument, pageNumber, rotation) {
    const render = async () => {
        if (!canvas.isConnected || canvas.dataset.rendered === "true") {
            return;
        }

        try {
            const page = await pdfDocument.getPage(pageNumber);
            const pageRotation = ((page.rotate + rotation) % 360 + 360) % 360;
            const baseViewport = page.getViewport({ scale: 1, rotation: pageRotation });
            const scale = Math.min(1, 180 / baseViewport.width, 240 / baseViewport.height);
            const viewport = page.getViewport({ scale, rotation: pageRotation });
            canvas.width = Math.ceil(viewport.width);
            canvas.height = Math.ceil(viewport.height);
            await page.render({
                canvasContext: canvas.getContext("2d"),
                viewport
            }).promise;
            canvas.dataset.rendered = "true";
            status.remove();
        } catch (error) {
            console.error(`Could not render PDF page ${pageNumber}`, error);
            status.textContent = `Preview unavailable: ${error.message}`;
            status.classList.add("error");
        }
    };

    pdfThumbnailJobs.set(canvas, render);
    if (pdfThumbnailObserver) {
        pdfThumbnailObserver.observe(canvas);
    } else {
        void render();
    }
}

function createPdfAction(label, action, attributes = {}) {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "secondaryButton pdfPageAction";
    button.textContent = label;
    button.dataset.pdfAction = action;
    Object.entries(attributes).forEach(([name, value]) => {
        button.dataset[name] = String(value);
    });
    return button;
}

function createPdfPageCard(documentData, page, documentIndex, pageIndex, mode) {
    const card = document.createElement("article");
    card.className = "pdfPageCard";

    const preview = document.createElement("div");
    preview.className = "pdfPagePreview";
    const canvas = document.createElement("canvas");
    canvas.className = "pdfPageCanvas";
    canvas.width = 1;
    canvas.height = 1;
    canvas.setAttribute("role", "img");
    canvas.setAttribute("aria-label", `Preview of page ${page.pageNumber} in ${documentData.file.name}`);
    const previewStatus = document.createElement("span");
    previewStatus.className = "pdfPagePreviewStatus";
    previewStatus.textContent = "Loading page preview...";
    preview.append(canvas, previewStatus);
    queuePdfThumbnail(canvas, previewStatus, documentData.pdfjsDocument, page.pageNumber, page.rotation);

    const details = document.createElement("div");
    details.className = "pdfPageDetails";
    const pageLabel = document.createElement("strong");
    pageLabel.textContent = `Page ${page.pageNumber}`;
    const rotationLabel = document.createElement("span");
    rotationLabel.textContent = page.rotation ? `Rotated ${page.rotation}°` : "Original rotation";
    details.append(pageLabel, rotationLabel);

    const controls = document.createElement("div");
    controls.className = "pdfPageControls";
    const includeLabel = document.createElement("label");
    includeLabel.className = "pdfPageInclude";
    const include = document.createElement("input");
    include.type = "checkbox";
    include.checked = page.selected;
    include.dataset.pdfPageSelect = "true";
    include.dataset.documentIndex = String(documentIndex);
    include.dataset.pageIndex = String(pageIndex);
    include.setAttribute("aria-label", `Include page ${page.pageNumber}`);
    includeLabel.append(include, document.createTextNode("Include"));
    controls.appendChild(includeLabel);

    if (mode === "merge") {
        const moveUp = createPdfAction("Up", "page-up", { documentIndex, pageIndex });
        moveUp.setAttribute("aria-label", `Move page ${page.pageNumber} up`);
        moveUp.disabled = pageIndex === 0;
        const moveDown = createPdfAction("Down", "page-down", { documentIndex, pageIndex });
        moveDown.setAttribute("aria-label", `Move page ${page.pageNumber} down`);
        moveDown.disabled = pageIndex === documentData.pages.length - 1;
        controls.append(moveUp, moveDown);
    }
    const rotateLeft = createPdfAction("Rotate left", "rotate-left", { documentIndex, pageIndex });
    rotateLeft.setAttribute("aria-label", `Rotate page ${page.pageNumber} left`);
    const rotateRight = createPdfAction("Rotate right", "rotate-right", { documentIndex, pageIndex });
    rotateRight.setAttribute("aria-label", `Rotate page ${page.pageNumber} right`);
    controls.append(rotateLeft, rotateRight);
    card.append(preview, details, controls);
    return card;
}

function renderPdfPages(container, documentData, documentIndex, mode) {
    const pages = document.createElement("div");
    pages.className = "pdfPageList";
    documentData.pages.forEach((page, pageIndex) => {
        pages.appendChild(createPdfPageCard(documentData, page, documentIndex, pageIndex, mode));
    });
    container.appendChild(pages);
}

function updatePdfActionButtons() {
    const mergeHasSelection = mergePdfDocuments.some(documentData =>
        documentData.pages.some(page => page.selected)
    );
    document.getElementById("mergePdfsBtn").disabled = !mergeHasSelection;

    const splitHasSelection = Boolean(splitPdfDocument && splitPdfDocument.pages.some(page => page.selected));
    document.getElementById("extractPdfPagesBtn").disabled = !splitHasSelection;
    document.getElementById("splitPdfZipBtn").disabled = !splitPdfDocument;
}

function renderMergePdfDocuments() {
    clearPdfPageList(mergePdfDocumentsElement);
    mergePdfDocuments.forEach((documentData, documentIndex) => {
        const section = document.createElement("section");
        section.className = "pdfDocument";

        const heading = document.createElement("div");
        heading.className = "pdfDocumentHeading";
        const name = document.createElement("strong");
        name.textContent = documentData.file.name;
        const pageCount = document.createElement("span");
        pageCount.textContent = `${documentData.pages.length} pages · ${formatPdfBytes(documentData.file.size)}`;
        const orderControls = document.createElement("div");
        orderControls.className = "pdfPageControls";
        const moveUp = createPdfAction("Move file up", "document-up", { documentIndex });
        const moveDown = createPdfAction("Move file down", "document-down", { documentIndex });
        moveUp.disabled = documentIndex === 0;
        moveDown.disabled = documentIndex === mergePdfDocuments.length - 1;
        orderControls.append(moveUp, moveDown);
        heading.append(name, pageCount, orderControls);

        const rangeLabel = document.createElement("label");
        rangeLabel.className = "pdfPageRangeLabel";
        rangeLabel.textContent = "Pages to include (blank selects all)";
        const rangeInput = document.createElement("input");
        rangeInput.type = "text";
        rangeInput.className = "localToolInput";
        rangeInput.value = documentData.rangeText;
        rangeInput.placeholder = `1-${documentData.pages.length}`;
        rangeInput.dataset.pdfRange = "true";
        rangeInput.dataset.documentIndex = String(documentIndex);
        rangeLabel.appendChild(rangeInput);
        const applyRange = createPdfAction("Apply page range", "apply-range", { documentIndex });

        section.append(heading, rangeLabel, applyRange);
        renderPdfPages(section, documentData, documentIndex, "merge");
        mergePdfDocumentsElement.appendChild(section);
    });
    updatePdfActionButtons();
}

function renderSplitPdfPages() {
    clearPdfPageList(splitPdfPagesElement);
    if (splitPdfDocument) {
        renderPdfPages(splitPdfPagesElement, splitPdfDocument, 0, "split");
    }
    updatePdfActionButtons();
}

async function loadLocalPdf(file) {
    const bytes = await readPdfFile(file);
    const parsedDocument = await loadPdfDocument(bytes);
    const pageCount = parsedDocument.getPageCount();
    if (pageCount > MAX_PDF_PAGES_PER_BATCH) {
        throw new Error(`PDFs may contain no more than ${MAX_PDF_PAGES_PER_BATCH} pages per batch.`);
    }

    const pdfjsDocument = await pdfjsLib.getDocument({
        data: bytes.slice(),
        isEvalSupported: false,
        enableXfa: false,
        useSystemFonts: true
    }).promise;
    if (pdfjsDocument.numPages !== pageCount) {
        await pdfjsDocument.destroy();
        throw new Error(`Could not read all pages in "${file.name}".`);
    }

    return {
        file,
        bytes,
        pdfjsDocument,
        rangeText: "",
        pages: Array.from({ length: pageCount }, (_, index) => ({
            pageNumber: index + 1,
            rotation: 0,
            selected: true
        }))
    };
}

function swapItems(items, firstIndex, secondIndex) {
    [items[firstIndex], items[secondIndex]] = [items[secondIndex], items[firstIndex]];
}

async function loadMergePdfs() {
    const button = document.getElementById("loadMergePdfs");
    const files = getFilesFromInput(document.getElementById("mergePdfFiles"));
    const loadedDocuments = [];
    button.disabled = true;
    try {
        validatePdfFiles(files);
        let totalPages = 0;
        for (let index = 0; index < files.length; index += 1) {
            setStatus(document.getElementById("mergePdfStatus"), `Reading PDF ${index + 1} of ${files.length} locally...`);
            const documentData = await loadLocalPdf(files[index]);
            totalPages += documentData.pages.length;
            if (totalPages > MAX_PDF_PAGES_PER_BATCH) {
                destroyPdfDocument(documentData);
                throw new Error(`Select no more than ${MAX_PDF_PAGES_PER_BATCH} pages total.`);
            }
            loadedDocuments.push(documentData);
        }

        mergePdfDocuments.forEach(destroyPdfDocument);
        mergePdfDocuments = loadedDocuments;
        renderMergePdfDocuments();
        setStatus(document.getElementById("mergePdfStatus"), `Loaded ${totalPages} PDF ${totalPages === 1 ? "page" : "pages"} locally.`);
    } catch (error) {
        loadedDocuments.forEach(destroyPdfDocument);
        setStatus(document.getElementById("mergePdfStatus"), error.message, true);
    } finally {
        button.disabled = false;
    }
}

function applyMergePageRange(documentIndex, input) {
    const documentData = mergePdfDocuments[documentIndex];
    if (!documentData) {
        return;
    }
    try {
        const selectedPages = new Set(parsePageRanges(input.value, documentData.pages.length));
        documentData.rangeText = input.value;
        documentData.pages.forEach(page => {
            page.selected = selectedPages.has(page.pageNumber);
        });
        renderMergePdfDocuments();
        setStatus(document.getElementById("mergePdfStatus"), `Selected ${selectedPages.size} pages from ${documentData.file.name}.`);
    } catch (error) {
        setStatus(document.getElementById("mergePdfStatus"), error.message, true);
    }
}

function applyPdfPageAction(event, mode) {
    const actionButton = event.target.closest("[data-pdf-action]");
    if (!actionButton) {
        return;
    }
    const documentIndex = Number(actionButton.dataset.documentIndex);
    const pageIndex = Number(actionButton.dataset.pageIndex);

    if (mode === "merge" && actionButton.dataset.pdfAction.startsWith("document-")) {
        const nextIndex = documentIndex + (actionButton.dataset.pdfAction === "document-up" ? -1 : 1);
        if (mergePdfDocuments[documentIndex] && mergePdfDocuments[nextIndex]) {
            swapItems(mergePdfDocuments, documentIndex, nextIndex);
            renderMergePdfDocuments();
        }
        return;
    }

    const documentData = mode === "merge"
        ? mergePdfDocuments[documentIndex]
        : splitPdfDocument;
    if (!documentData) {
        return;
    }

    if (actionButton.dataset.pdfAction === "apply-range") {
        const section = actionButton.closest(".pdfDocument");
        applyMergePageRange(documentIndex, section.querySelector("[data-pdf-range]"));
        return;
    }

    const page = documentData.pages[pageIndex];
    if (!page) {
        return;
    }
    if (actionButton.dataset.pdfAction === "rotate-left") {
        page.rotation = (page.rotation + 270) % 360;
    } else if (actionButton.dataset.pdfAction === "rotate-right") {
        page.rotation = (page.rotation + 90) % 360;
    } else if (mode === "merge" && actionButton.dataset.pdfAction === "page-up" && pageIndex > 0) {
        swapItems(documentData.pages, pageIndex, pageIndex - 1);
    } else if (mode === "merge" && actionButton.dataset.pdfAction === "page-down" && pageIndex < documentData.pages.length - 1) {
        swapItems(documentData.pages, pageIndex, pageIndex + 1);
    } else {
        return;
    }

    if (mode === "merge") {
        renderMergePdfDocuments();
    } else {
        renderSplitPdfPages();
    }
}

mergePdfDocumentsElement.addEventListener("change", event => {
    const input = event.target.closest("[data-pdf-page-select]");
    if (!input) {
        return;
    }
    const documentData = mergePdfDocuments[Number(input.dataset.documentIndex)];
    const page = documentData && documentData.pages[Number(input.dataset.pageIndex)];
    if (page) {
        page.selected = input.checked;
        updatePdfActionButtons();
    }
});
mergePdfDocumentsElement.addEventListener("click", event => applyPdfPageAction(event, "merge"));
document.getElementById("loadMergePdfs").addEventListener("click", loadMergePdfs);
document.getElementById("mergePdfsBtn").addEventListener("click", async event => {
    const button = event.currentTarget;
    button.disabled = true;
    try {
        const output = await buildPdfFromPages(mergePdfDocuments.map(documentData => ({
            bytes: documentData.bytes,
            pages: documentData.pages
                .filter(page => page.selected)
                .map(page => ({ pageNumber: page.pageNumber, rotation: page.rotation }))
        })));
        if (output.byteLength > MAX_PDF_BATCH_BYTES) {
            throw new Error(`Merged PDF must be smaller than ${formatPdfBytes(MAX_PDF_BATCH_BYTES)}.`);
        }
        downloadBlob(new Blob([output], { type: "application/pdf" }), "tinyweb-merged.pdf");
        setStatus(document.getElementById("mergePdfStatus"), `Merged PDF downloaded (${formatPdfBytes(output.byteLength)}).`);
    } catch (error) {
        setStatus(document.getElementById("mergePdfStatus"), error.message, true);
    } finally {
        updatePdfActionButtons();
    }
});
document.getElementById("resetMergePdfs").addEventListener("click", () => {
    mergePdfDocuments.forEach(destroyPdfDocument);
    mergePdfDocuments = [];
    document.getElementById("mergePdfFiles").value = "";
    clearPdfPageList(mergePdfDocumentsElement);
    updatePdfActionButtons();
    setStatus(document.getElementById("mergePdfStatus"), "");
});

async function loadSplitPdf() {
    const button = document.getElementById("loadSplitPdf");
    const [file] = getFilesFromInput(document.getElementById("splitPdfFile"));
    button.disabled = true;
    try {
        validatePdfFiles(file ? [file] : []);
        const loadedDocument = await loadLocalPdf(file);
        if (splitPdfDocument) {
            destroyPdfDocument(splitPdfDocument);
        }
        splitPdfDocument = loadedDocument;
        document.getElementById("splitPageRanges").value = "";
        renderSplitPdfPages();
        setStatus(document.getElementById("splitPdfStatus"), `Loaded ${loadedDocument.pages.length} pages locally.`);
    } catch (error) {
        setStatus(document.getElementById("splitPdfStatus"), error.message, true);
    } finally {
        button.disabled = false;
    }
}

document.getElementById("loadSplitPdf").addEventListener("click", loadSplitPdf);
document.getElementById("applySplitRanges").addEventListener("click", () => {
    if (!splitPdfDocument) {
        setStatus(document.getElementById("splitPdfStatus"), "Load a PDF first.", true);
        return;
    }
    try {
        const selectedPages = new Set(parsePageRanges(
            document.getElementById("splitPageRanges").value,
            splitPdfDocument.pages.length
        ));
        splitPdfDocument.pages.forEach(page => {
            page.selected = selectedPages.has(page.pageNumber);
        });
        renderSplitPdfPages();
        setStatus(document.getElementById("splitPdfStatus"), `Selected ${selectedPages.size} pages.`);
    } catch (error) {
        setStatus(document.getElementById("splitPdfStatus"), error.message, true);
    }
});
splitPdfPagesElement.addEventListener("change", event => {
    const input = event.target.closest("[data-pdf-page-select]");
    if (!input || !splitPdfDocument) {
        return;
    }
    const page = splitPdfDocument.pages[Number(input.dataset.pageIndex)];
    if (page) {
        page.selected = input.checked;
        updatePdfActionButtons();
    }
});
splitPdfPagesElement.addEventListener("click", event => applyPdfPageAction(event, "split"));
document.getElementById("extractPdfPagesBtn").addEventListener("click", async event => {
    if (!splitPdfDocument) {
        setStatus(document.getElementById("splitPdfStatus"), "Load a PDF first.", true);
        return;
    }
    const button = event.currentTarget;
    button.disabled = true;
    try {
        const selectedPages = splitPdfDocument.pages.filter(page => page.selected);
        const output = await extractPdfPages(
            splitPdfDocument.bytes,
            selectedPages.map(page => page.pageNumber),
            Object.fromEntries(selectedPages.map(page => [page.pageNumber, page.rotation]))
        );
        if (output.byteLength > MAX_PDF_BATCH_BYTES) {
            throw new Error(`Output PDF must be smaller than ${formatPdfBytes(MAX_PDF_BATCH_BYTES)}.`);
        }
        downloadBlob(new Blob([output], { type: "application/pdf" }), "tinyweb-extracted-pages.pdf");
        setStatus(document.getElementById("splitPdfStatus"), `Selected pages downloaded (${formatPdfBytes(output.byteLength)}).`);
    } catch (error) {
        setStatus(document.getElementById("splitPdfStatus"), error.message, true);
    } finally {
        updatePdfActionButtons();
    }
});
document.getElementById("splitPdfZipBtn").addEventListener("click", async event => {
    if (!splitPdfDocument) {
        setStatus(document.getElementById("splitPdfStatus"), "Load a PDF first.", true);
        return;
    }
    const button = event.currentTarget;
    button.disabled = true;
    try {
        const outputFiles = [];
        for (const page of splitPdfDocument.pages) {
            const bytes = await extractPdfPages(
                splitPdfDocument.bytes,
                [page.pageNumber],
                { [page.pageNumber]: page.rotation }
            );
            const pageName = `page-${String(page.pageNumber).padStart(3, "0")}.pdf`;
            outputFiles.push({ name: pageName, blob: new Blob([bytes], { type: "application/pdf" }) });
        }
        const archive = await createZipBlob(outputFiles);
        downloadBlob(archive, "tinyweb-split-pages.zip");
        setStatus(document.getElementById("splitPdfStatus"), `Downloaded ${outputFiles.length} pages as a ZIP.`);
    } catch (error) {
        setStatus(document.getElementById("splitPdfStatus"), error.message, true);
    } finally {
        updatePdfActionButtons();
    }
});
document.getElementById("resetSplitPdf").addEventListener("click", () => {
    destroyPdfDocument(splitPdfDocument);
    splitPdfDocument = null;
    document.getElementById("splitPdfFile").value = "";
    document.getElementById("splitPageRanges").value = "";
    clearPdfPageList(splitPdfPagesElement);
    updatePdfActionButtons();
    setStatus(document.getElementById("splitPdfStatus"), "");
});
updatePdfActionButtons();

const resizeFiles = document.getElementById("resizeFiles");
const resizeWidth = document.getElementById("resizeWidth");
const resizeHeight = document.getElementById("resizeHeight");
const resizePercentage = document.getElementById("resizePercentage");
let resizeSourceDimensions = null;
let resizePreviewUrls = [];
let resizeLoadId = 0;

function setResizeDimensions(width, height) {
    resizeWidth.value = String(Math.max(1, Math.round(width)));
    resizeHeight.value = String(Math.max(1, Math.round(height)));
}

function applyResizePercentage() {
    if (!resizeSourceDimensions || resizePercentage.value === "custom") {
        return;
    }
    const scale = Number(resizePercentage.value) / 100;
    setResizeDimensions(
        resizeSourceDimensions.width * scale,
        resizeSourceDimensions.height * scale
    );
}

async function readResizeSourceDimensions(file) {
    if (typeof createImageBitmap === "function") {
        const bitmap = await createImageBitmap(file);
        try {
            computeResizeDimensions(bitmap.width, bitmap.height, bitmap.width, bitmap.height, "stretch");
            return { width: bitmap.width, height: bitmap.height };
        } finally {
            bitmap.close();
        }
    }

    const url = URL.createObjectURL(file);
    try {
        const image = await new Promise((resolve, reject) => {
            const element = new Image();
            element.onload = () => resolve(element);
            element.onerror = () => reject(new Error("The selected file could not be decoded as an image."));
            element.src = url;
        });
        computeResizeDimensions(image.naturalWidth, image.naturalHeight, image.naturalWidth, image.naturalHeight, "stretch");
        return { width: image.naturalWidth, height: image.naturalHeight };
    } finally {
        URL.revokeObjectURL(url);
    }
}

resizeFiles.addEventListener("change", async () => {
    resizeLoadId += 1;
    const currentLoadId = resizeLoadId;
    resizePreviewUrls.forEach(url => url.revoke());
    resizePreviewUrls = [];
    document.getElementById("resizeResults").replaceChildren();
    resizeSourceDimensions = null;
    const file = getFilesFromInput(resizeFiles)[0];
    if (!file) {
        setStatus(document.getElementById("resizeStatus"), "");
        return;
    }

    try {
        validateImageFiles([file]);
        const dimensions = await readResizeSourceDimensions(file);
        if (currentLoadId !== resizeLoadId) {
            return;
        }
        resizeSourceDimensions = dimensions;
        resizePercentage.value = "100";
        applyResizePercentage();
        setStatus(
            document.getElementById("resizeStatus"),
            `Original size: ${resizeSourceDimensions.width} × ${resizeSourceDimensions.height}px.`
        );
    } catch (error) {
        setStatus(document.getElementById("resizeStatus"), error.message, true);
    }
});

resizePercentage.addEventListener("change", applyResizePercentage);
resizeWidth.addEventListener("input", () => {
    resizePercentage.value = "custom";
    if (document.getElementById("resizeAspectLock").checked && resizeSourceDimensions) {
        const width = Number(resizeWidth.value);
        if (width > 0) {
            resizeHeight.value = String(Math.max(1, Math.round(width * resizeSourceDimensions.height / resizeSourceDimensions.width)));
        }
    }
});
resizeHeight.addEventListener("input", () => {
    resizePercentage.value = "custom";
    if (document.getElementById("resizeAspectLock").checked && resizeSourceDimensions) {
        const height = Number(resizeHeight.value);
        if (height > 0) {
            resizeWidth.value = String(Math.max(1, Math.round(height * resizeSourceDimensions.width / resizeSourceDimensions.height)));
        }
    }
});
document.getElementById("resizeQuality").addEventListener("input", event => {
    document.getElementById("resizeQualityValue").value = `${event.currentTarget.value}%`;
});
function updateResizeOptions() {
    const format = document.getElementById("resizeFormat").value;
    document.getElementById("resizeQuality").disabled = format === "png";
    document.getElementById("resizeBackground").disabled = format !== "jpeg";
}
document.getElementById("resizeFormat").addEventListener("change", updateResizeOptions);

document.getElementById("resizeImageBtn").addEventListener("click", async event => {
    const status = document.getElementById("resizeStatus");
    const results = document.getElementById("resizeResults");
    const button = event.currentTarget;
    resizePreviewUrls.forEach(url => url.revoke());
    resizePreviewUrls = [];
    results.replaceChildren();

    try {
        const [file] = validateImageFiles(getFilesFromInput(resizeFiles));
        if (!resizeSourceDimensions) {
            throw new Error("Select an image and wait for its dimensions to load before resizing.");
        }
        const width = Number(resizeWidth.value);
        const height = Number(resizeHeight.value);
        computeResizeDimensions(resizeSourceDimensions.width, resizeSourceDimensions.height, width, height, document.getElementById("resizeFit").value);
        button.disabled = true;
        setStatus(status, "Resizing image locally...");
        const format = document.getElementById("resizeFormat").value;
        const processed = await processImageFile(file, {
            format,
            quality: Number(document.getElementById("resizeQuality").value) / 100,
            width,
            height,
            fit: document.getElementById("resizeFit").value,
            background: document.getElementById("resizeBackground").value
        });
        const filename = getImageOutputName(file.name, format, "resized");
        results.appendChild(createImageResult(file, processed, filename, resizePreviewUrls));
        setStatus(status, `Image resized to ${processed.width} × ${processed.height}px.`);
    } catch (error) {
        setStatus(status, error.message, true);
    } finally {
        button.disabled = false;
    }
});

document.getElementById("resetResizer").addEventListener("click", () => {
    resizeLoadId += 1;
    resizePreviewUrls.forEach(url => url.revoke());
    resizePreviewUrls = [];
    resizeFiles.value = "";
    resizeSourceDimensions = null;
    resizePercentage.value = "100";
    resizeWidth.value = "";
    resizeHeight.value = "";
    document.getElementById("resizeAspectLock").checked = true;
    document.getElementById("resizeFit").value = "contain";
    document.getElementById("resizeFormat").value = "webp";
    document.getElementById("resizeQuality").value = "90";
    document.getElementById("resizeQualityValue").value = "90%";
    document.getElementById("resizeBackground").value = "#ffffff";
    document.getElementById("resizeResults").replaceChildren();
    updateResizeOptions();
    setStatus(document.getElementById("resizeStatus"), "");
});
updateResizeOptions();

function updateColorTool() {
    const input = document.getElementById("colorHex").value;
    const background = document.getElementById("colorBackground").value;
    const contrast = document.getElementById("colorContrast");
    const status = document.getElementById("colorStatus");
    const outputIds = ["colorHexOutput", "colorRgbOutput", "colorHslOutput"];

    try {
        const color = convertColor(input);
        document.getElementById(outputIds[0]).value = color.hex;
        document.getElementById(outputIds[1]).value = color.rgb;
        document.getElementById(outputIds[2]).value = color.hsl;
        document.getElementById("colorSwatch").style.backgroundColor = color.hex;
        contrast.style.backgroundColor = background;
        contrast.style.color = color.hex;

        const ratio = getContrastRatio(color.hex, background);
        const normalPass = ratio >= 4.5;
        const largePass = ratio >= 3;
        contrast.replaceChildren();
        const result = document.createElement("span");
        result.textContent = `Contrast: ${ratio.toFixed(2)}:1 · Normal text: ${normalPass ? "AA pass" : "AA fail"} · Large text: ${largePass ? "AA pass" : "AA fail"}`;
        contrast.appendChild(result);
        setStatus(status, "Color values updated.");
    } catch (error) {
        outputIds.forEach(id => { document.getElementById(id).value = ""; });
        contrast.replaceChildren();
        contrast.style.backgroundColor = "";
        contrast.style.color = "";
        setStatus(status, error.message, true);
    }
}

document.getElementById("colorHex").addEventListener("input", updateColorTool);
document.getElementById("colorBackground").addEventListener("input", updateColorTool);
document.querySelectorAll("[data-copy-color]").forEach(button => {
    button.addEventListener("click", async () => {
        const value = document.getElementById(button.dataset.copyColor).value;
        if (!value) {
            setStatus(document.getElementById("colorStatus"), "Enter a valid color first.", true);
            return;
        }

        try {
            await copyText(value);
            setStatus(document.getElementById("colorStatus"), `${value} copied.`);
        } catch (error) {
            setStatus(document.getElementById("colorStatus"), error.message, true);
        }
    });
});
updateColorTool();

const passwordMode = document.getElementById("passwordMode");
const passwordOutput = document.getElementById("passwordOutput");
const passwordStatus = document.getElementById("passwordStatus");
const passwordLength = document.getElementById("passwordLength");
passwordLength.addEventListener("input", () => {
    document.getElementById("passwordLengthValue").value = passwordLength.value;
});
passwordMode.addEventListener("change", () => {
    document.getElementById("passwordOptions").classList.toggle("hidden", passwordMode.value !== "password");
    document.getElementById("passphraseOptions").classList.toggle("hidden", passwordMode.value !== "passphrase");
    passwordOutput.value = "";
    setStatus(passwordStatus, "");
});
document.getElementById("generatePasswordBtn").addEventListener("click", () => {
    try {
        passwordOutput.value = passwordMode.value === "passphrase"
            ? generatePassphrase({
                wordCount: Number(document.getElementById("passphraseWordCount").value),
                separator: document.getElementById("passphraseSeparator").value,
                capitalize: document.getElementById("passphraseCapitalize").checked
            })
            : generatePassword({
                length: Number(passwordLength.value),
                lowercase: document.getElementById("passwordLowercase").checked,
                uppercase: document.getElementById("passwordUppercase").checked,
                numbers: document.getElementById("passwordNumbers").checked,
                symbols: document.getElementById("passwordSymbols").checked
            });
        setStatus(passwordStatus, passwordMode.value === "passphrase" ? "Passphrase generated locally." : "Password generated locally.");
    } catch (error) {
        setStatus(passwordStatus, error.message, true);
    }
});
document.getElementById("copyPasswordOutput").addEventListener("click", async () => {
    if (!passwordOutput.value) {
        setStatus(passwordStatus, "Generate a value first.", true);
        return;
    }
    try {
        await copyText(passwordOutput.value);
        setStatus(passwordStatus, "Generated value copied.");
    } catch (error) {
        setStatus(passwordStatus, error.message, true);
    }
});

const hashFileInput = document.getElementById("hashFileInput");
const hashProgress = document.getElementById("hashProgress");
const hashOutput = document.getElementById("hashOutput");
const hashStatus = document.getElementById("hashStatus");
const calculateHashBtn = document.getElementById("calculateHashBtn");
hashFileInput.addEventListener("change", () => {
    hashOutput.value = "";
    document.getElementById("expectedHash").value = "";
    hashProgress.classList.add("hidden");
    const [file] = getFilesFromInput(hashFileInput);
    if (file && file.size > MAX_HASH_FILE_BYTES) {
        setStatus(hashStatus, `The selected file exceeds the ${formatBytes(MAX_HASH_FILE_BYTES)} hashing limit.`, true);
        return;
    }
    setStatus(hashStatus, file ? `${file.name} (${formatBytes(file.size)}) selected.` : "");
});
calculateHashBtn.addEventListener("click", async () => {
    const [file] = getFilesFromInput(hashFileInput);
    if (!file) {
        setStatus(hashStatus, "Choose a file first.", true);
        return;
    }
    const expected = document.getElementById("expectedHash").value.trim();
    if (expected) {
        try {
            compareSha256(expected, expected);
        } catch (error) {
            setStatus(hashStatus, error.message, true);
            return;
        }
    }

    calculateHashBtn.disabled = true;
    hashProgress.value = 0;
    hashProgress.classList.remove("hidden");
    hashOutput.value = "";
    try {
        const digest = await hashFileSha256(file, {
            onProgress: progress => {
                hashProgress.value = progress;
                setStatus(hashStatus, `Hashing locally: ${progress}%`);
            }
        });
        hashOutput.value = digest;
        if (expected) {
            const matches = compareSha256(digest, expected);
            setStatus(hashStatus, matches ? "SHA-256 matches the expected digest." : "SHA-256 does not match the expected digest.", !matches);
        } else {
            setStatus(hashStatus, `SHA-256 calculated locally for ${file.name} (${formatBytes(file.size)}).`);
        }
    } catch (error) {
        setStatus(hashStatus, error.message, true);
    } finally {
        calculateHashBtn.disabled = false;
    }
});
document.getElementById("copyHashOutput").addEventListener("click", async () => {
    if (!hashOutput.value) {
        setStatus(hashStatus, "Calculate a digest first.", true);
        return;
    }
    try {
        await copyText(hashOutput.value);
        setStatus(hashStatus, "SHA-256 digest copied.");
    } catch (error) {
        setStatus(hashStatus, error.message, true);
    }
});
document.getElementById("resetHashTool").addEventListener("click", () => {
    hashFileInput.value = "";
    document.getElementById("expectedHash").value = "";
    hashOutput.value = "";
    hashProgress.value = 0;
    hashProgress.classList.add("hidden");
    setStatus(hashStatus, "");
});

const unitCategory = document.getElementById("unitCategory");
const unitFrom = document.getElementById("unitFrom");
const unitTo = document.getElementById("unitTo");
const unitFromValue = document.getElementById("unitFromValue");
const unitToValue = document.getElementById("unitToValue");
function renderUnitOptions() {
    const units = UNIT_DEFINITIONS[unitCategory.value];
    const previousFrom = unitFrom.value;
    const previousTo = unitTo.value;
    [unitFrom, unitTo].forEach(select => {
        select.replaceChildren();
        Object.entries(units).forEach(([value, unit]) => {
            const option = document.createElement("option");
            option.value = value;
            option.textContent = unit.label;
            select.appendChild(option);
        });
    });
    unitFrom.value = units[previousFrom] ? previousFrom : Object.keys(units)[0];
    unitTo.value = units[previousTo] ? previousTo : Object.keys(units)[1] || Object.keys(units)[0];
    updateUnitConversion();
}
function updateUnitConversion(direction = "from") {
    try {
        const sourceValue = direction === "from" ? unitFromValue : unitToValue;
        const targetValue = direction === "from" ? unitToValue : unitFromValue;
        const fromUnit = direction === "from" ? unitFrom.value : unitTo.value;
        const toUnit = direction === "from" ? unitTo.value : unitFrom.value;
        const converted = convertUnit(sourceValue.value, unitCategory.value, fromUnit, toUnit);
        targetValue.value = Number(converted.toPrecision(12)).toString();
        setStatus(document.getElementById("unitStatus"), "Conversion updated.");
    } catch (error) {
        (direction === "from" ? unitToValue : unitFromValue).value = "";
        setStatus(document.getElementById("unitStatus"), error.message, true);
    }
}
unitCategory.addEventListener("change", renderUnitOptions);
unitFrom.addEventListener("change", () => updateUnitConversion("from"));
unitTo.addEventListener("change", () => updateUnitConversion("from"));
unitFromValue.addEventListener("input", () => updateUnitConversion("from"));
unitToValue.addEventListener("input", () => updateUnitConversion("to"));
document.getElementById("swapUnitsBtn").addEventListener("click", () => {
    const oldFrom = unitFrom.value;
    unitFrom.value = unitTo.value;
    unitTo.value = oldFrom;
    unitFromValue.value = unitToValue.value;
    updateUnitConversion();
});
renderUnitOptions();

const urlToolInput = document.getElementById("urlToolInput");
const urlToolOutput = document.getElementById("urlToolOutput");
const urlToolStatus = document.getElementById("urlToolStatus");
const urlQueryPreview = document.getElementById("urlQueryPreview");
function renderUrlQuery(result) {
    urlQueryPreview.replaceChildren();
    const heading = document.createElement("strong");
    heading.textContent = `Query parameters (${result.parameters.length})`;
    urlQueryPreview.appendChild(heading);
    if (result.parameters.length === 0) {
        const empty = document.createElement("p");
        empty.textContent = "This URL has no query parameters.";
        urlQueryPreview.appendChild(empty);
        return;
    }
    const table = document.createElement("table");
    const header = document.createElement("tr");
    ["Name", "Value"].forEach(text => {
        const cell = document.createElement("th");
        cell.scope = "col";
        cell.textContent = text;
        header.appendChild(cell);
    });
    const thead = document.createElement("thead");
    thead.appendChild(header);
    const tbody = document.createElement("tbody");
    result.parameters.forEach(parameter => {
        const row = document.createElement("tr");
        [parameter.name, parameter.value].forEach(value => {
            const cell = document.createElement("td");
            cell.textContent = value;
            row.appendChild(cell);
        });
        tbody.appendChild(row);
    });
    table.append(thead, tbody);
    urlQueryPreview.appendChild(table);
}
function runUrlConversion(operation) {
    urlQueryPreview.replaceChildren();
    try {
        urlToolOutput.value = encodeUrlValue(urlToolInput.value, {
            mode: document.getElementById("urlToolMode").value,
            operation
        });
        setStatus(urlToolStatus, operation === "encode" ? "URL value encoded." : "URL value decoded.");
    } catch (error) {
        urlToolOutput.value = "";
        setStatus(urlToolStatus, error.message, true);
    }
}
document.getElementById("encodeUrlBtn").addEventListener("click", () => runUrlConversion("encode"));
document.getElementById("decodeUrlBtn").addEventListener("click", () => runUrlConversion("decode"));
document.getElementById("inspectUrlBtn").addEventListener("click", () => {
    try {
        const result = inspectUrlQuery(urlToolInput.value);
        urlToolOutput.value = result.href;
        renderUrlQuery(result);
        setStatus(urlToolStatus, `Inspected ${result.parameters.length} query ${result.parameters.length === 1 ? "parameter" : "parameters"}.`);
    } catch (error) {
        urlToolOutput.value = "";
        urlQueryPreview.replaceChildren();
        setStatus(urlToolStatus, error.message, true);
    }
});
document.getElementById("copyUrlOutput").addEventListener("click", async () => {
    if (!urlToolOutput.value) {
        setStatus(urlToolStatus, "Create a result first.", true);
        return;
    }
    try {
        await copyText(urlToolOutput.value);
        setStatus(urlToolStatus, "Result copied.");
    } catch (error) {
        setStatus(urlToolStatus, error.message, true);
    }
});

const timestampOutputIds = {
    iso: "timestampIso",
    utc: "timestampUtc",
    local: "timestampLocal",
    relative: "timestampRelative",
    seconds: "timestampSeconds",
    milliseconds: "timestampMilliseconds"
};
function runTimestampConversion() {
    try {
        const timestamp = parseTimestampInput(
            document.getElementById("timestampInput").value,
            document.getElementById("timestampInputMode").value
        );
        const result = getTimestampFormats(timestamp);
        Object.entries(timestampOutputIds).forEach(([key, id]) => {
            document.getElementById(id).value = result[key];
        });
        setStatus(document.getElementById("timestampStatus"), "Timestamp converted.");
    } catch (error) {
        Object.values(timestampOutputIds).forEach(id => {
            document.getElementById(id).value = "";
        });
        setStatus(document.getElementById("timestampStatus"), error.message, true);
    }
}
document.getElementById("convertTimestampBtn").addEventListener("click", runTimestampConversion);
document.getElementById("useCurrentTimeBtn").addEventListener("click", () => {
    document.getElementById("timestampInputMode").value = "seconds";
    document.getElementById("timestampInput").value = String(Math.floor(Date.now() / 1000));
    runTimestampConversion();
});

let utilityQrCanvas = null;
let utilityQrSvg = "";
const utilityQrContainer = document.getElementById("utilityQRCode");
const qrDownloadPng = document.getElementById("downloadUtilityQR");
const qrDownloadSvg = document.getElementById("downloadUtilityQRSvg");
const qrSettings = [
    "qrPreset",
    "qrInput",
    "qrWifiSsid",
    "qrWifiPassword",
    "qrWifiSecurity",
    "qrWifiHidden",
    "qrVcardName",
    "qrVcardPhone",
    "qrVcardEmail",
    "qrVcardOrganization",
    "qrSize",
    "qrErrorCorrection",
    "qrDarkColor",
    "qrLightColor"
].map(id => document.getElementById(id));

function clearUtilityQr() {
    utilityQrCanvas = null;
    utilityQrSvg = "";
    utilityQrContainer.replaceChildren();
    qrDownloadPng.classList.add("hidden");
    qrDownloadSvg.classList.add("hidden");
}

function updateQrPresetFields() {
    const preset = document.getElementById("qrPreset").value;
    document.getElementById("qrTextFields").classList.toggle("hidden", preset !== "text");
    document.getElementById("qrWifiFields").classList.toggle("hidden", preset !== "wifi");
    document.getElementById("qrVcardFields").classList.toggle("hidden", preset !== "vcard");
    const passwordLabel = document.querySelector('label[for="qrWifiPassword"]');
    const passwordInput = document.getElementById("qrWifiPassword");
    const openNetwork = document.getElementById("qrWifiSecurity").value === "nopass";
    passwordInput.disabled = openNetwork;
    passwordInput.required = !openNetwork;
    passwordLabel.classList.toggle("hidden", openNetwork);
    passwordInput.classList.toggle("hidden", openNetwork);
}

function getUtilityQrPayload() {
    return buildQrPayload({
        type: document.getElementById("qrPreset").value,
        text: document.getElementById("qrInput").value,
        wifiSsid: document.getElementById("qrWifiSsid").value,
        wifiPassword: document.getElementById("qrWifiPassword").value,
        wifiSecurity: document.getElementById("qrWifiSecurity").value,
        wifiHidden: document.getElementById("qrWifiHidden").checked,
        vcardName: document.getElementById("qrVcardName").value,
        vcardPhone: document.getElementById("qrVcardPhone").value,
        vcardEmail: document.getElementById("qrVcardEmail").value,
        vcardOrganization: document.getElementById("qrVcardOrganization").value
    });
}

function drawQrMatrix(canvas, matrix, size, dark, light) {
    const context = canvas.getContext("2d");
    if (!context) {
        throw new Error("Canvas QR previews are unavailable in this browser.");
    }
    const quietZone = 4;
    const viewSize = matrix.length + quietZone * 2;
    canvas.width = size;
    canvas.height = size;
    context.fillStyle = light;
    context.fillRect(0, 0, size, size);
    context.fillStyle = dark;
    matrix.forEach((row, rowIndex) => {
        row.forEach((isDark, columnIndex) => {
            if (isDark) {
                const left = Math.floor(((columnIndex + quietZone) / viewSize) * size);
                const top = Math.floor(((rowIndex + quietZone) / viewSize) * size);
                const right = Math.ceil(((columnIndex + quietZone + 1) / viewSize) * size);
                const bottom = Math.ceil(((rowIndex + quietZone + 1) / viewSize) * size);
                context.fillRect(left, top, right - left, bottom - top);
            }
        });
    });
}

function invalidateUtilityQr() {
    if (utilityQrCanvas || utilityQrSvg) {
        clearUtilityQr();
        setStatus(document.getElementById("qrStatus"), "QR settings changed. Create a new code to download it.");
    }
}

document.getElementById("qrPreset").addEventListener("change", () => {
    updateQrPresetFields();
    invalidateUtilityQr();
});
document.getElementById("qrWifiSecurity").addEventListener("change", () => {
    updateQrPresetFields();
    invalidateUtilityQr();
});
qrSettings.forEach(control => {
    control.addEventListener("input", invalidateUtilityQr);
    control.addEventListener("change", invalidateUtilityQr);
});
updateQrPresetFields();

document.getElementById("createQRBtn").addEventListener("click", () => {
    clearUtilityQr();
    try {
        const payload = getUtilityQrPayload();
        if (typeof QRCode === "undefined") {
            throw new Error("The QR library could not load. Check your connection and reload the page.");
        }
        const size = Number(document.getElementById("qrSize").value);
        const dark = document.getElementById("qrDarkColor").value;
        const light = document.getElementById("qrLightColor").value;
        createQrSvg([[true]], { size, dark, light });
        const correction = QRCode.CorrectLevel[document.getElementById("qrErrorCorrection").value];
        const qr = new QRCode(utilityQrContainer, {
            text: payload,
            width: size,
            height: size,
            colorDark: dark,
            colorLight: light,
            correctLevel: correction
        });
        const matrixSize = qr._oQRCode.getModuleCount();
        const matrix = Array.from({ length: matrixSize }, (_, row) =>
            Array.from({ length: matrixSize }, (_, column) => qr._oQRCode.isDark(row, column))
        );
        utilityQrSvg = createQrSvg(matrix, { size, dark, light });
        utilityQrCanvas = document.createElement("canvas");
        utilityQrCanvas.className = "utilityQrPreview";
        utilityQrCanvas.setAttribute("role", "img");
        utilityQrCanvas.setAttribute("aria-label", "Generated QR code preview");
        drawQrMatrix(utilityQrCanvas, matrix, size, dark, light);
        utilityQrContainer.replaceChildren(utilityQrCanvas);
        qrDownloadPng.classList.remove("hidden");
        qrDownloadSvg.classList.remove("hidden");
        setStatus(document.getElementById("qrStatus"), "QR code created locally. Test it with a scanner before sharing.");
    } catch (error) {
        clearUtilityQr();
        setStatus(document.getElementById("qrStatus"), error.message, true);
    }
});

qrDownloadPng.addEventListener("click", () => {
    if (!utilityQrCanvas) {
        setStatus(document.getElementById("qrStatus"), "Create a QR code first.", true);
        return;
    }
    try {
        utilityQrCanvas.toBlob(blob => {
            if (!blob) {
                setStatus(document.getElementById("qrStatus"), "Could not create the PNG download.", true);
                return;
            }
            try {
                downloadBlob(blob, "tinyweb-qr.png");
                setStatus(document.getElementById("qrStatus"), "PNG QR code downloaded.");
            } catch (error) {
                setStatus(document.getElementById("qrStatus"), error.message, true);
            }
        }, "image/png");
    } catch (error) {
        setStatus(document.getElementById("qrStatus"), error.message, true);
    }
});
qrDownloadSvg.addEventListener("click", () => {
    if (!utilityQrSvg) {
        setStatus(document.getElementById("qrStatus"), "Create a QR code first.", true);
        return;
    }
    try {
        downloadBlob(new Blob([utilityQrSvg], { type: "image/svg+xml;charset=utf-8" }), "tinyweb-qr.svg");
        setStatus(document.getElementById("qrStatus"), "SVG QR code downloaded.");
    } catch (error) {
        setStatus(document.getElementById("qrStatus"), error.message, true);
    }
});

async function loadPublicShare(token) {
    document.querySelector(".siteHeader").classList.add("hidden");
    document.querySelector(".toolTabs").classList.add("hidden");
    document.querySelector("main").classList.add("hidden");
    document.querySelector(".footer").classList.add("hidden");
    document.getElementById("publicShare").classList.remove("hidden");

    try {
        const data = await apiRequest(`/api/shares/${encodeURIComponent(token)}`);
        document.getElementById("publicShareTitle").textContent = data.title || "Shared content";
        document.getElementById("publicShareExpiry").textContent =
            `Expires ${new Date(data.expiresAt).toLocaleString()}`;

        if (data.kind === "PASTE") {
            const paste = document.getElementById("publicPaste");
            paste.textContent = data.content;
            paste.classList.remove("hidden");
        } else if (data.kind === "FILE") {
            const download = document.getElementById("publicDownload");
            download.href = `/api/shares/${encodeURIComponent(token)}/download`;
            download.textContent = `Download ${data.fileName} (${formatFileSize(data.sizeBytes)})`;
            download.classList.remove("hidden");
        } else {
            throw new Error("Unsupported share type");
        }
    } catch (err) {
        setStatus(document.getElementById("publicShareStatus"), err.message, true);
    }
}

mountTools(document.querySelector(".utilityCards"));
initializeCustomCursor();
initializeScrollReveals();
renderRecentLinks();
if (shareToken) {
    loadPublicShare(shareToken);
} else {
    loadCurrentUser();
}
