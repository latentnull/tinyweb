const { createObjectUrl, downloadBlob } = require("./localToolSupport.js");
const { zip } = require("./archiveTools.js");

function range(buffer, start, end) {
    const from = Math.round(start * buffer.sampleRate);
    const to = Math.round(end * buffer.sampleRate);
    if (!Number.isFinite(start) || !Number.isFinite(end) || start < 0 || end > buffer.duration ||
        to <= from || to > buffer.length) throw new Error("Choose a start before the end within the track.");
    return { from, to };
}

function wav(buffer, start, end, bits = 16) {
    if (![16, 24, 32].includes(bits)) throw new Error("Choose 16, 24 or 32 bit PCM.");
    const { from, to } = range(buffer, start, end);
    const channels = Array.from({ length: buffer.numberOfChannels }, (_, i) => buffer.getChannelData(i));
    const frameSize = channels.length * (bits / 8);
    const bytes = (to - from) * frameSize;
    const data = new DataView(new ArrayBuffer(44 + bytes));
    function label(offset, text) {
        for (let i = 0; i < text.length; i++) data.setUint8(offset + i, text.charCodeAt(i));
    }
    label(0, "RIFF");
    data.setUint32(4, 36 + bytes, true);
    label(8, "WAVEfmt ");
    data.setUint32(16, 16, true);
    data.setUint16(20, 1, true);
    data.setUint16(22, channels.length, true);
    data.setUint32(24, buffer.sampleRate, true);
    data.setUint32(28, buffer.sampleRate * frameSize, true);
    data.setUint16(32, frameSize, true);
    data.setUint16(34, bits, true);
    label(36, "data");
    data.setUint32(40, bytes, true);
    let offset = 44;
    for (let i = from; i < to; i++) {
        for (const samples of channels) {
            const sample = Math.min(1, Math.max(-1, samples[i]));
            const scale = 2 ** (bits - 1);
            const value = Math.round(sample * (sample < 0 ? scale : scale - 1));
            if (bits === 16) data.setInt16(offset, value, true);
            else if (bits === 32) data.setInt32(offset, value, true);
            else {
                data.setUint16(offset, value & 0xffff, true);
                data.setUint8(offset + 2, value >> 16);
            }
            offset += bits / 8;
        }
    }
    return new Blob([data.buffer], { type: "audio/wav" });
}

function drawWaveform(canvas, buffer, start, end) {
    const ctx = canvas.getContext("2d");
    const { width, height } = canvas;
    ctx.clearRect(0, 0, width, height);
    ctx.fillStyle = "#3478f63d";
    ctx.fillRect(start / buffer.duration * width, 0, (end - start) / buffer.duration * width, height);
    ctx.fillStyle = "#4888f8";
    const samples = buffer.getChannelData(0);
    const step = samples.length / width;
    for (let x = 0; x < width; x++) {
        let peak = 0;
        for (let i = Math.floor(x * step); i < (x + 1) * step; i += Math.max(1, Math.floor(step / 200))) {
            peak = Math.max(peak, Math.abs(samples[i]));
        }
        ctx.fillRect(x, (1 - peak) * height / 2, 1, Math.max(1, peak * height));
    }
}

function audio(ui) {
    ui.hint("Choose mono or stereo audio up to 25 MB and 10 minutes. Times are in seconds.");
    const file = ui.field("File", "Audio file", "file", "", ui.body, { accept: "audio/*" });
    const canvas = ui.element("canvas");
    canvas.width = 900;
    canvas.height = 180;
    canvas.hidden = true;
    canvas.setAttribute("aria-label", "Waveform with highlighted selection");
    ui.body.append(canvas);
    const row = ui.block();
    const props = { min: 0, step: "any", disabled: true };
    const start = ui.field("Start", "Start (s)", "number", 0, row, props);
    const end = ui.field("End", "End (s)", "number", 0, row, props);
    let context, buffer, source;
    function stop() {
        source?.stop();
        source = null;
        play.textContent = "Play selection";
    }
    function close() {
        stop();
        context?.close();
        context = buffer = null;
        canvas.hidden = true;
        start.value = end.value = 0;
        start.disabled = end.disabled = play.disabled = save.disabled = true;
    }
    const play = ui.button("Play selection", async () => {
        if (source) return stop();
        const current = context;
        await current.resume();
        if (current !== context) return;
        const { from, to } = range(buffer, start.valueAsNumber, end.valueAsNumber);
        source = context.createBufferSource();
        source.buffer = buffer;
        source.connect(context.destination);
        source.onended = event => { if (event.target === source) stop(); };
        source.start(0, from / buffer.sampleRate, (to - from) / buffer.sampleRate);
        play.textContent = "Stop";
    });
    const save = ui.button("Export WAV", () => {
        downloadBlob(wav(buffer, start.valueAsNumber, end.valueAsNumber), "selection.wav");
    });
    function update() {
        stop();
        play.disabled = save.disabled = true;
        try {
            range(buffer, start.valueAsNumber, end.valueAsNumber);
            drawWaveform(canvas, buffer, start.valueAsNumber, end.valueAsNumber);
            play.disabled = save.disabled = false;
            ui.message((end.valueAsNumber - start.valueAsNumber).toFixed(3) + " seconds selected.");
        } catch (error) {
            drawWaveform(canvas, buffer, 0, 0);
            ui.message(error.message, true);
        }
    }
    close();
    ui.cleanup.push(close);
    row.addEventListener("input", update);
    file.addEventListener("change", async () => {
        close();
        const selected = file.files[0];
        if (!selected) return ui.message();
        if (selected.size > 25 * 1024 * 1024) return ui.message("Choose a file up to 25 MB.", true);
        ui.message("Decoding audio…");
        try {
            context = new AudioContext();
            const decoded = await context.decodeAudioData(await selected.arrayBuffer());
            if (!ui.active() || file.files[0] !== selected) return;
            if (decoded.duration > 600 || decoded.numberOfChannels > 2) throw new Error();
            buffer = decoded;
            start.disabled = end.disabled = canvas.hidden = false;
            end.value = start.max = end.max = String(buffer.duration);
            update();
        } catch {
            if (file.files[0] !== selected) return;
            close();
            ui.message("Cannot decode this file. Use supported mono or stereo audio up to 10 minutes.", true);
        }
    });
}

function video(ui) {
    const file = ui.field("File", "Local video", "file", "", ui.body, { accept: "video/*" });
    const player = ui.element("video");
    player.controls = player.playsInline = true;
    player.hidden = true;
    ui.body.append(player);
    const time = ui.field("Time", "Seek to (seconds)", "number", 0, ui.body, { step: "any", min: 0, disabled: true });
    const preview = ui.element("canvas");
    preview.setAttribute("aria-label", "Captured frame");
    preview.hidden = true;
    ui.body.append(preview);
    let url;
    function clear() {
        player.pause();
        player.removeAttribute("src");
        player.load();
        url?.revoke();
        url = null;
        preview.width = preview.height = 0;
        preview.hidden = player.hidden = time.disabled = save.disabled = true;
        time.value = 0;
    }
    const save = ui.button("Capture PNG", () => {
        if (player.seeking || player.readyState < 2) throw new Error("Wait for the frame to load.");
        player.pause();
        if (player.videoWidth * player.videoHeight > 33554432) throw new Error("Frame exceeds 32 megapixels.");
        preview.width = player.videoWidth;
        preview.height = player.videoHeight;
        preview.getContext("2d").drawImage(player, 0, 0);
        preview.hidden = false;
        const current = url;
        const name = "frame-" + player.currentTime.toFixed(3) + ".png";
        preview.toBlob(blob => {
            if (!current || current !== url) return;
            if (!blob) return ui.message("Cannot export this frame.", true);
            downloadBlob(blob, name);
            ui.message("Saved " + preview.width + " × " + preview.height + " PNG.");
        });
    });
    save.disabled = true;
    ui.cleanup.push(clear);
    file.addEventListener("change", () => {
        clear();
        ui.message();
        if (!file.files.length) return;
        url = createObjectUrl(file.files[0]);
        player.src = url.value;
        player.hidden = false;
    });
    player.onloadeddata = () => {
        time.disabled = save.disabled = false;
        time.max = player.duration;
        ui.message(player.videoWidth + " × " + player.videoHeight + " pixels");
    };
    player.onseeking = () => { save.disabled = true; };
    player.onseeked = () => { save.disabled = !url; };
    time.oninput = () => { save.disabled = !time.value || !time.validity.valid; };
    player.ontimeupdate = () => {
        if (document.activeElement !== time) time.value = player.currentTime.toFixed(3);
    };
    time.onchange = () => {
        if (!time.value || !time.validity.valid) return ui.message("Enter a time within the video.", true);
        player.pause();
        save.disabled = false;
        player.currentTime = time.valueAsNumber;
        ui.message();
    };
    player.onerror = () => {
        if (url) {
            clear();
            ui.message("Cannot play this video. Try another format.", true);
        }
    };
}

module.exports = { fileTools: { audio, video, zip }, range, wav };
