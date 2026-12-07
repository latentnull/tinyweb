const shortenBtn = document.getElementById("shortenBtn");
const urlInput = document.getElementById("urlInput");
const result = document.getElementById("result");
const shortUrl = document.getElementById("shortUrl");
const copyBtn = document.getElementById("copyBtn");
const openBtn = document.getElementById("openBtn");
const customCodeInput = document.getElementById("customCode");
const expiry = document.getElementById("expiry");
const qrContainer = document.getElementById("qrcode");
const downloadQR = document.getElementById("downloadQR");
const recentLinksContainer = document.getElementById("recentLinks");

renderRecentLinks();

shortenBtn.addEventListener("click", async () => {
    const url = urlInput.value.trim();
    if (!url) {
        alert("Please enter a URL");
        return;
    }
    try {
        shortenBtn.disabled = true;
        shortenBtn.textContent = "Generating...";

        const response = await fetch("/shorten", {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify({
                url,
                customCode: customCodeInput.value.trim(),
                expiry: expiry.value
            })
        });
        const data = await response.json();

        if (!response.ok) {
            throw new Error(data.message || "Something went wrong");
        }

        result.classList.remove("hidden");

        shortUrl.textContent = data.data.shortUrl;
        shortUrl.href = data.data.shortUrl;

        // Clear previous QR
        qrContainer.innerHTML = "";

        // Generate QR Code
        new QRCode(qrContainer, {
            text: data.data.shortUrl,
            width: 180,
            height: 180,
        });

        // Copy Button
        copyBtn.onclick = () => {
            navigator.clipboard.writeText(data.data.shortUrl);
            alert("Link copied!");
        };

        // Open Button
        openBtn.onclick = () => {
            window.open(data.data.shortUrl, "_blank", "noopener,noreferrer");
        };

        saveRecentLink(data.data);

    } catch (err) {

        alert(err.message);

    } finally {

        shortenBtn.disabled = false;
        shortenBtn.textContent = "SHORTEN";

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
    links.unshift({
        shortCode: link.shortCode,
        shortUrl: link.shortUrl
    });

    try {
        localStorage.setItem("recentLinks", JSON.stringify(links.slice(0, 10)));
    } catch (err) {
        console.error("Could not save recent link to local storage", err);
    }

    renderRecentLinks();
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

        const linkAnchor = document.createElement("a");
        linkAnchor.href = link.shortUrl;
        linkAnchor.target = "_blank";
        linkAnchor.rel = "noopener noreferrer";
        linkAnchor.textContent = link.shortCode;

        const actions = document.createElement("div");
        actions.className = "recentActions";

        const statsButton = createRecentAction("stats", "Show link stats");
        const copyButton = createRecentAction("copy", "Copy short link");
        const removeButton = createRecentAction("remove", "Remove from recent links");
        const stats = document.createElement("p");
        stats.className = "recentStats";
        stats.setAttribute("aria-live", "polite");
        stats.hidden = true;

        statsButton.addEventListener("click", async () => {
            stats.hidden = false;
            stats.textContent = "Loading stats...";

            try {
                const response = await fetch(`/stats/${encodeURIComponent(link.shortCode)}`);
                const data = await response.json();
                if (!response.ok) {
                    throw new Error(data.message || "Could not load link stats");
                }

                stats.textContent = `${data.clicks} clicks · created ${new Date(data.createdAt).toLocaleDateString()}`;
            } catch (err) {
                stats.textContent = err.message;
            }
        });

        copyButton.addEventListener("click", async () => {
            try {
                await navigator.clipboard.writeText(link.shortUrl);
                copyButton.textContent = "copied";
            } catch (err) {
                console.error("Could not copy short link", err);
                copyButton.textContent = "copy failed";
            }
        });

        removeButton.addEventListener("click", () => {
            try {
                const remainingLinks = getRecentLinks().filter(item => item.shortCode !== link.shortCode);
                localStorage.setItem("recentLinks", JSON.stringify(remainingLinks));
                renderRecentLinks();
            } catch (err) {
                console.error("Could not remove recent link", err);
                removeButton.textContent = "remove failed";
            }
        });

        actions.append(statsButton, copyButton, removeButton);
        item.append(linkAnchor, actions);
        recentLinksContainer.append(item, stats);
    });
}

function createRecentAction(text, label) {
    const button = document.createElement("button");
    button.type = "button";
    button.textContent = text;
    button.setAttribute("aria-label", label);
    return button;
}

function isHttpUrl(value) {
    try {
        return ["http:", "https:"].includes(new URL(value, window.location.origin).protocol);
    } catch {
        return false;
    }
}

downloadQR.addEventListener("click", () => {

    const img = document.querySelector("#qrcode img");

    if (!img) {
        alert("Generate a QR code first.");
        return;
    }

    const link = document.createElement("a");

    link.href = img.src;
    link.download = "tinyweb-qr.png";

    link.click();

});