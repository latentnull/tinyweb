const assert = require("node:assert/strict");
const test = require("node:test");
const {
    bindFileDropZone,
    copyText,
    createObjectUrl,
    downloadBlob,
    formatFileSize,
    getFilesFromDrop,
    getFilesFromInput,
    resetTextTool
} = require("../public/localToolSupport.js");

test("file helpers normalize selected and dropped file lists", () => {
    const files = [{ name: "one.txt" }, { name: "two.txt" }];
    assert.deepEqual(getFilesFromInput({ files }), files);
    assert.deepEqual(getFilesFromDrop({ dataTransfer: { files } }), files);
    assert.deepEqual(getFilesFromInput(null), []);
    assert.deepEqual(getFilesFromDrop({}), []);
});

test("file sizes are readable and reject invalid values", () => {
    assert.equal(formatFileSize(0), "0 B");
    assert.equal(formatFileSize(1536), "1.5 KB");
    assert.equal(formatFileSize(Number.NaN), "");
    assert.equal(formatFileSize(-1), "");
});

test("managed object URLs are revoked at most once", () => {
    const revoked = [];
    const objectUrl = createObjectUrl({}, {
        createObjectURL: () => "blob:test",
        revokeObjectURL: value => revoked.push(value)
    });

    assert.equal(objectUrl.value, "blob:test");
    objectUrl.revoke();
    objectUrl.revoke();
    assert.deepEqual(revoked, ["blob:test"]);
});

test("downloads remove temporary links and schedule object URL cleanup", () => {
    const revoked = [];
    const scheduled = [];
    let clicked = false;
    let removed = false;
    const link = {
        parentNode: null,
        click() {
            clicked = true;
        }
    };
    const body = {
        appendChild(node) {
            node.parentNode = this;
        },
        removeChild(node) {
            node.parentNode = null;
            removed = true;
        }
    };

    downloadBlob("contents", "result.txt", {
        documentRef: {
            body,
            createElement: () => link
        },
        urlApi: {
            createObjectURL: () => "blob:download",
            revokeObjectURL: value => revoked.push(value)
        },
        schedule: (callback, delay) => scheduled.push({ callback, delay })
    });

    assert.equal(link.download, "result.txt");
    assert.equal(clicked, true);
    assert.equal(removed, true);
    assert.deepEqual(revoked, []);
    assert.equal(scheduled[0].delay, 1000);
    scheduled[0].callback();
    assert.deepEqual(revoked, ["blob:download"]);
});

test("file drop zones signal drops and remove listeners on cleanup", () => {
    const listeners = new Map();
    const classes = new Set();
    const child = {};
    const element = {
        classList: {
            add: value => classes.add(value),
            remove: value => classes.delete(value)
        },
        addEventListener(name, handler) {
            listeners.set(name, handler);
        },
        removeEventListener(name) {
            listeners.delete(name);
        },
        contains(target) {
            return target === child;
        }
    };
    const selected = [];
    const cleanup = bindFileDropZone(element, files => selected.push(...files));
    const dispatch = (name, event = {}) => listeners.get(name)({
        preventDefault() {},
        ...event
    });

    dispatch("dragenter");
    assert.equal(classes.has("is-dragging"), true);
    dispatch("dragleave", { relatedTarget: child });
    assert.equal(classes.has("is-dragging"), true);
    dispatch("drop", { dataTransfer: { files: [{ name: "one.txt" }] } });
    assert.equal(classes.has("is-dragging"), false);
    assert.deepEqual(selected.map(file => file.name), ["one.txt"]);

    cleanup();
    assert.equal(listeners.size, 0);
});

test("copy helper reports unavailable clipboard support", async () => {
    let copied = "";
    await copyText("hello", {
        writeText: async value => { copied = value; }
    });
    assert.equal(copied, "hello");
    await assert.rejects(copyText("hello", null), /Clipboard access is unavailable/);
});

test("text tool reset clears values and status states", () => {
    const classes = new Set(["error", "success"]);
    const status = {
        textContent: "Previous status",
        classList: { remove: (...values) => values.forEach(value => classes.delete(value)) }
    };
    const input = { value: "input" };
    const output = { value: "output" };

    resetTextTool({ inputs: [input], outputs: [output], statusElements: [status] });

    assert.equal(input.value, "");
    assert.equal(output.value, "");
    assert.equal(status.textContent, "");
    assert.deepEqual(classes, new Set());
});
