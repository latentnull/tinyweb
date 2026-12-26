module.exports = (group) => {
    group("Images")(
        "OCR",
        "Read printed English text from a clear local image using a bundled recognition model.",
        ["*Image=image/*"],
        async ([f], ctx) => {
            ctx.message("Starting local text recognition…");
            const worker = await require("tesseract.js").createWorker("eng", 1, {
                workerPath: "/ocr/worker.min.js",
                corePath: "/ocr/core.wasm.js",
                langPath: "/ocr",
                workerBlobURL: false,
            });
            let closed = false;
            function stop() {
                if (!closed) {
                    closed = true;
                    worker.terminate();
                }
            }
            ctx.dispose(stop);
            if (closed) return;
            try {
                const { data } = await worker.recognize((await require("./imageWorkbench").decode(f)).canvas);
                ctx.message("Recognition complete.");
                return data.text.trim() || "No text detected.";
            } finally {
                stop();
            }
        },
        { action: "Read text" },
    );
    group("Media")(
        "Speech to Text",
        "Dictate using an installed on-device language pack in a supported browser.",
        ["Language=en-US"],
        null,
        {
            mount({ inputs, button, cleanup, output, active, message }) {
                const write = output();
                let recognition;
                button("Start dictation", async () => {
                    if (recognition) return;
                    const Engine = window.SpeechRecognition || window.webkitSpeechRecognition;
                    if (!Engine?.available || !("processLocally" in Engine.prototype))
                        throw Error("On-device recognition is unavailable in this browser.");
                    const lang = inputs[0].value;
                    const availability = await Engine.available({ langs: [lang], processLocally: true });
                    if (!active()) return;
                    if (availability !== "available")
                        throw Error("Install a local speech language pack for " + lang + " in your browser.");
                    recognition = new Engine();
                    recognition.lang = lang;
                    recognition.processLocally = true;
                    recognition.continuous = true;
                    recognition.onresult = (e) =>
                        write(Array.from(e.results, (r) => r[0].transcript).join(" "));
                    recognition.onerror = (e) => message(e.error, true);
                    recognition.onend = () => {
                        recognition = null;
                    };
                    recognition.start();
                });
                button("Stop", () => recognition?.stop());
                cleanup.push(() => recognition?.abort());
            },
        },
    );
};
