import { upload } from "@vercel/blob/client";
import {
    bindFileDropZone,
    copyText,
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
    }, { threshold: 0.12, rootMargin: "0px 0px -8% 0px" });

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
    const target = tool && document.querySelector(tool.route);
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
    document.getElementById("tools").scrollIntoView({ block: "start" });
    shareTab.focus({ preventScroll: true });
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
        new QRCode(qrContainer, { text: shortUrl, width: 180, height: 180 });

        document.getElementById("copyBtn").onclick = async () => {
            await navigator.clipboard.writeText(shortUrl);
        };
        document.getElementById("openBtn").onclick = () => {
            window.open(shortUrl, "_blank", "noopener,noreferrer");
        };
        document.getElementById("downloadQR").onclick = () => {
            downloadQrImage(qrContainer, "tinyweb-qr.png");
        };

        saveRecentLink(data.data);
    } catch (err) {
        alert(err.message);
    } finally {
        button.disabled = false;
        button.textContent = "shorten";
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

document.getElementById("createQRBtn").addEventListener("click", () => {
    const value = document.getElementById("qrInput").value.trim();
    const container = document.getElementById("utilityQRCode");
    container.replaceChildren();
    document.getElementById("downloadUtilityQR").classList.add("hidden");

    if (!value) {
        setStatus(document.getElementById("qrStatus"), "Enter text or a URL first.", true);
        return;
    }

    new QRCode(container, { text: value, width: 180, height: 180 });
    document.getElementById("downloadUtilityQR").classList.remove("hidden");
    setStatus(document.getElementById("qrStatus"), "QR code created.");
});

document.getElementById("downloadUtilityQR").addEventListener("click", () => {
    downloadQrImage(document.getElementById("utilityQRCode"), "tinyweb-qr.png");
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

initializeCustomCursor();
initializeScrollReveals();
renderRecentLinks();
if (shareToken) {
    loadPublicShare(shareToken);
} else {
    loadCurrentUser();
}
