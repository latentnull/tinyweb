function getFilesFromInput(input) {
    return Array.from(input && input.files ? input.files : []);
}

function getFilesFromDrop(event) {
    const files = event && event.dataTransfer ? event.dataTransfer.files : null;
    return Array.from(files || []);
}

function formatFileSize(bytes) {
    if (!Number.isFinite(bytes) || bytes < 0) {
        return "";
    }

    const units = ["B", "KB", "MB", "GB"];
    let value = bytes;
    let unitIndex = 0;
    while (value >= 1024 && unitIndex < units.length - 1) {
        value /= 1024;
        unitIndex += 1;
    }
    return `${value.toFixed(unitIndex === 0 ? 0 : 1)} ${units[unitIndex]}`;
}

function createObjectUrl(blob, urlApi = globalThis.URL) {
    const value = urlApi.createObjectURL(blob);
    let revoked = false;

    return {
        value,
        revoke() {
            if (!revoked) {
                urlApi.revokeObjectURL(value);
                revoked = true;
            }
        }
    };
}

function downloadBlob(blob, fileName, {
    documentRef = globalThis.document,
    urlApi = globalThis.URL,
    schedule = globalThis.setTimeout
} = {}) {
    const objectUrl = createObjectUrl(blob, urlApi);
    const link = documentRef.createElement("a");
    link.href = objectUrl.value;
    link.download = fileName;
    link.hidden = true;

    try {
        documentRef.body.appendChild(link);
        link.click();
    } finally {
        if (link.parentNode) {
            link.parentNode.removeChild(link);
        }
        schedule(() => objectUrl.revoke(), 1000);
    }
}

function bindFileDropZone(element, onFiles) {
    function activate(event) {
        event.preventDefault();
        element.classList.add("is-dragging");
    }

    function deactivate(event) {
        event.preventDefault();
        if (!event.relatedTarget || !element.contains(event.relatedTarget)) {
            element.classList.remove("is-dragging");
        }
    }

    function handleDrop(event) {
        event.preventDefault();
        element.classList.remove("is-dragging");
        const files = getFilesFromDrop(event);
        if (files.length > 0) {
            onFiles(files);
        }
    }

    const handlers = {
        dragenter: activate,
        dragover: activate,
        dragleave: deactivate,
        drop: handleDrop
    };

    Object.entries(handlers).forEach(([eventName, handler]) => {
        element.addEventListener(eventName, handler);
    });

    return () => {
        Object.entries(handlers).forEach(([eventName, handler]) => {
            element.removeEventListener(eventName, handler);
        });
        element.classList.remove("is-dragging");
    };
}

async function copyText(text, clipboardApi) {
    const clipboard = clipboardApi
        || (typeof navigator !== "undefined" ? navigator.clipboard : null);
    if (!clipboard || typeof clipboard.writeText !== "function") {
        throw new Error("Clipboard access is unavailable in this browser.");
    }
    await clipboard.writeText(text);
}

function resetTextTool({ inputs = [], outputs = [], statusElements = [] }) {
    inputs.forEach(input => { input.value = ""; });
    outputs.forEach(output => { output.value = ""; });
    statusElements.forEach(status => {
        status.textContent = "";
        status.classList.remove("error", "success");
    });
}

module.exports = {
    bindFileDropZone,
    copyText,
    createObjectUrl,
    downloadBlob,
    formatFileSize,
    getFilesFromDrop,
    getFilesFromInput,
    resetTextTool
};
