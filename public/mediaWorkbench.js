const { surface, send, frame, finish } = require("./imageWorkbench");
const { wav } = require("./fileTools");
const audio = "*Audio=audio/*",
    video = "*Video=video/*",
    any = "*Media=audio/*,video/*";
function buffer(length, channels = 1, sampleRate = 44100) {
    if (length < 1 || !Number.isFinite(length) || length * channels > 50e6)
        throw Error("Use a shorter clip or adjust the duration.");
    return new AudioBuffer({ length: Math.round(length), numberOfChannels: channels, sampleRate });
}
function play(blob, ctx, name, kind = "audio") {
    const player = document.createElement(kind);
    player.controls = true;
    player.src = URL.createObjectURL(blob);
    ctx.dispose(() => {
        player.pause();
        URL.revokeObjectURL(player.src);
    });
    ctx.show(player);
    ctx.save(blob, name);
}
function exportSound(b, ctx, bits = 16) {
    play(wav(b, 0, b.duration, bits), ctx, "result.wav");
    return { seconds: b.duration, channels: b.numberOfChannels, sampleRate: b.sampleRate };
}
const sine = (x) => Math.sin(2 * Math.PI * x);
function synth([seconds, x, y], ctx, n) {
    const rate = 44100,
        dtmf = n === "DTMF Tone Generator",
        keys = "123A456B789C*0#D";
    if (dtmf) {
        x = seconds.toUpperCase();
        if (!/^[\dA-D*#]+$/.test(x)) throw Error("Use digits, *, # or A-D.");
        seconds = x.length * 0.22;
    }
    if (seconds <= 0 || seconds > 120) throw Error("Choose up to 120 seconds.");
    if (n === "Metronome" && (x < 30 || x > 260 || y < 1))
        throw Error("Use 30 to 260 BPM and at least one beat.");
    let b = buffer(seconds * rate, n === "Binaural Beats" ? 2 : 1),
        left = b.getChannelData(0),
        pink = [0, 0, 0],
        brown = 0;
    for (let i = 0; i < b.length; i++) {
        const t = i / rate,
            fade = Math.min(1, t * 200, (seconds - t) * 200);
        let v;
        if (dtmf) {
            let key = keys.indexOf(x[Math.floor(t / 0.22)]),
                u = t % 0.22;
            v =
                u > 0.16
                    ? 0
                    : (sine([697, 770, 852, 941][key >> 2] * u) +
                          sine([1209, 1336, 1477, 1633][key % 4] * u)) *
                      0.5 *
                      Math.min(1, u * 200, (0.16 - u) * 200);
        } else if (n === "White / Pink / Brown Noise") {
            let r = Math.random() * 2 - 1;
            brown = (brown + 0.02 * r) / 1.02;
            pink[0] = 0.99765 * pink[0] + r * 0.099046;
            pink[1] = 0.963 * pink[1] + r * 0.2965164;
            pink[2] = 0.57 * pink[2] + r * 1.0526913;
            v =
                x === "White"
                    ? r
                    : x === "Brown"
                      ? brown * 3
                      : (pink[0] + pink[1] + pink[2] + r * 0.1848) * 0.18;
        } else if (n === "Metronome") {
            let beat = (t * x) / 60,
                u = ((beat % 1) * 60) / x;
            v = sine((Math.floor(beat) % y ? 700 : 1200) * u) * Math.exp(-80 * u);
        } else if (n === "Frequency Sweep") v = sine(x * t + ((y - x) * t * t) / (2 * seconds));
        else if (n === "Binaural Beats") {
            v = sine(t * x);
            b.getChannelData(1)[i] = sine(t * y) * 0.12 * fade;
        } else
            v =
                y === "Square"
                    ? Math.sign(sine(t * x))
                    : y === "Triangle"
                      ? (2 * Math.asin(sine(t * x))) / Math.PI
                      : y === "Saw"
                        ? 2 * ((t * x) % 1) - 1
                        : sine(t * x);
        left[i] = v * 0.12 * fade;
    }
    return exportSound(b, ctx);
}
async function sound(f, rate = 44100) {
    if (rate < 8000 || rate > 96000) throw Error("Choose 8000 through 96000 Hz.");
    let ctx = new OfflineAudioContext(2, 1, rate);
    try {
        return await ctx.decodeAudioData(await f.arrayBuffer());
    } catch {
        throw Error("No supported audio track. Try another format.");
    }
}
function stretch(b, tempo, semitones) {
    const { SoundTouch, SimpleFilter, WebAudioBufferSource } = require("soundtouchjs");
    const proc = new SoundTouch();
    proc.tempo = tempo;
    proc.pitchSemitones = semitones;
    const dest = buffer(b.length / tempo, Math.min(b.numberOfChannels, 2)),
        source = buffer(b.length + 65536, dest.numberOfChannels);
    for (let i = 0; i < source.numberOfChannels; i++) source.copyToChannel(b.getChannelData(i), i);
    let filter = new SimpleFilter(new WebAudioBufferSource(source), proc),
        chunk = new Float32Array(8192);
    for (let pos = 0; pos < dest.length;) {
        let count = filter.extract(chunk, Math.min(4096, dest.length - pos));
        if (!count) break;
        for (let c = 0; c < dest.numberOfChannels; c++) {
            let a = dest.getChannelData(c);
            for (let j = 0; j < count; j++) a[pos + j] = chunk[2 * j + c];
        }
        pos += count;
    }
    return dest;
}
async function plot(b, ctx, spectrum) {
    let a = b.getChannelData(0),
        g = surface(1024, 384),
        peak = 0,
        freq = 0;
    g.fillStyle = "#091323";
    g.fillRect(0, 0, 1024, 384);
    g.fillStyle = "#71ccff";
    if (spectrum) {
        let fft = new (require("fft.js"))(2048),
            out = fft.createComplexArray(),
            data = new Float32Array(2048);
        for (let x = 0; x < 1024; x++) {
            let start = Math.floor((x * a.length) / 1024);
            for (let j = 0; j < 2048; j++)
                data[j] = (a[start + j] || 0) * (0.5 - 0.5 * Math.cos((2 * Math.PI * j) / 2048));
            fft.realTransform(out, data);
            for (let j = 1; j <= 384; j++) {
                let level = Math.hypot(out[2 * j], out[2 * j + 1]);
                if (level > peak) {
                    peak = level;
                    freq = (j * b.sampleRate) / 2048;
                }
                let l = Math.min(1, Math.log1p(level * 5) / 7);
                g.fillStyle = "hsl(" + (224 - l * 200) + " 88% " + (7 + 60 * l) + "%)";
                g.fillRect(x, 384 - j, 1, 1);
            }
        }
    } else
        for (let x = 0; x < 1024; x++) {
            let lo = 0,
                hi = 0;
            for (let i = Math.floor((x * a.length) / 1024); i < ((x + 1) * a.length) / 1024; i++) {
                lo = Math.min(lo, a[i]);
                hi = Math.max(hi, a[i]);
            }
            g.fillRect(x, 192 - hi * 188, 1, Math.max(1, (hi - lo) * 188));
        }
    return (spectrum ? "Strongest visible bin " + freq.toFixed(1) + " Hz\n" : "") + (await send(g, ctx));
}
async function audioEdit(n, [f, x, y], ctx) {
    if (n === "Audio Joiner") {
        const parts = [];
        let length = 0;
        for (const file of f) {
            let b = await sound(file);
            length += b.length;
            parts.push(b);
            if (length > 25e6) throw Error("Choose shorter audio files.");
        }
        let gap = Math.round(x * 44100);
        if (gap < 0 && parts.some((b) => b.length < -gap))
            throw Error("Use a crossfade shorter than the shortest clip.");
        let out = buffer(length + (parts.length - 1) * gap, 2),
            pos = 0;
        for (let b of parts) {
            for (let i = 0; i < 2; i++) {
                const data = b.getChannelData(Math.min(i, b.numberOfChannels - 1)),
                    target = out.getChannelData(i);
                if (gap >= 0 || !pos) target.set(data, pos);
                else {
                    for (let j = 0; j < -gap; j++) {
                        const mix = j / -gap;
                        target[pos + j] = target[pos + j] * (1 - mix) + data[j] * mix;
                    }
                    target.set(data.subarray(-gap), pos - gap);
                }
            }
            pos += b.length + gap;
        }
        return exportSound(out, ctx);
    }
    let b = await sound(f, n === "Audio Converter" ? x : 44100),
        rate = b.sampleRate,
        len = b.length,
        ch = b.numberOfChannels;
    if (n === "Audio Inspector")
        return { duration: b.duration, channels: ch, decodedRate: rate, bytes: f.size, format: f.type };
    if (n === "Audio Waveform" || n === "Audio Spectrogram") return plot(b, ctx, n === "Audio Spectrogram");
    if (
        (["Audio Speed", "Audio Tempo"].includes(n) && (x < 0.25 || x > 4)) ||
        (n === "Audio Pitch" && Math.abs(x) > 12)
    )
        throw Error("Use 0.25–4× or up to 12 semitones.");
    if (n === "Audio Tempo" || n === "Audio Pitch")
        return exportSound(stretch(b, n === "Audio Tempo" ? x : 1, n === "Audio Pitch" ? x : 0), ctx);
    let channels = Array.from({ length: ch }, (_, i) => b.getChannelData(i)),
        peak = 0;
    if (n === "Normalize Audio")
        for (let data of channels) for (let v of data) peak = Math.max(peak, Math.abs(v));
    if (n === "Remove Silence") {
        let pos = 0;
        const block = 441;
        for (let i = 0; i < len; i += block)
            if (channels.some((a) => a.subarray(i, i + block).some((v) => Math.abs(v) > 10 ** (x / 20)))) {
                for (let a of channels) a.copyWithin(pos, i, i + block);
                pos += Math.min(len - i, block);
            }
        if (!pos) throw Error("No audio above threshold.");
        len = pos;
    }
    const speed = n === "Audio Speed" ? x : 1,
        out = buffer(len / speed, n === "Stereo to Mono" ? (x === "Mono" ? 1 : 2) : ch, rate);
    for (let c = 0; c < out.numberOfChannels; c++) {
        let data = out.getChannelData(c),
            src = channels[c % ch];
        for (let i = 0; i < out.length; i++) {
            let v = src[Math.min(len - 1, Math.floor(i * speed))];
            if (n === "Reverse Audio") v = src[len - 1 - i];
            if (n === "Stereo to Mono")
                v =
                    x === "Mono"
                        ? channels.reduce((s, a) => s + a[i], 0) / ch
                        : channels[(x === "Swap" ? 1 - c : c) % ch][i];
            if (n === "Audio Volume") v *= x / 100;
            if (n === "Audio Fade")
                v *= Math.min(1, x > 0 ? i / (x * rate) : 1, y > 0 ? (len - i - 1) / (y * rate) : 1);
            if (n === "Normalize Audio" && peak) v *= 10 ** (Math.min(0, x) / 20) / peak;
            data[i] = v;
        }
    }
    return exportSound(out, ctx, n === "Audio Converter" ? Number(y) : 16);
}
function recorder(stream, type, ctx, bitrate) {
    if (!window.MediaRecorder) throw Error("Recording is unavailable in this browser.");
    const mimeType = type === "auto" ? "" : type;
    if (mimeType && !MediaRecorder.isTypeSupported(mimeType)) throw Error("Choose a supported format.");
    const rec = new MediaRecorder(stream, { mimeType, videoBitsPerSecond: bitrate || 2500000 }),
        chunks = [];
    rec.ondataavailable = (e) => {
        if (e.data.size) chunks.push(e.data);
    };
    rec.onstop = () => {
        if (ctx.active() && chunks.length) {
            const mime = rec.mimeType.split(";")[0];
            play(
                new Blob(chunks, { type: mime }),
                ctx,
                "recording." + mime.split("/")[1],
                mime.split("/")[0],
            );
        }
    };
    return rec;
}
function recordUI(n, { inputs, button, cleanup, active, block, message }) {
    let rec,
        stream,
        preview = block("benchPreview"),
        release = [];
    function stop() {
        if (rec?.state === "recording") rec.stop();
        stream?.getTracks().forEach((t) => t.stop());
        stream = null;
        rec = null;
    }
    function reset() {
        stop();
        release.splice(0).forEach((f) => f());
        preview.replaceChildren();
    }
    cleanup.push(reset);
    const ctx = {
        active,
        dispose: (fn) => release.push(fn),
        show: (v) => preview.append(v),
        save: (blob, name) =>
            button("Download " + name, () => require("./localToolSupport").downloadBlob(blob, name), preview),
    };
    button("Start recording", async () => {
        if (rec) return;
        reset();
        try {
            stream = await (n === "Screen Recorder"
                ? navigator.mediaDevices.getDisplayMedia({ video: true, audio: inputs[0].checked })
                : navigator.mediaDevices.getUserMedia({
                      video: n === "Webcam Recorder",
                      audio: n === "Voice Recorder" || inputs[0].checked,
                  }));
            if (!active()) return stop();
            rec = recorder(stream, "auto", ctx);
            stream.getTracks().forEach((t) => (t.onended = stop));
            rec.start(1000);
            message("Recording…");
        } catch (e) {
            stop();
            throw e;
        }
    });
    button("Stop and save", stop);
}
async function videoEdit(n, [file, x, y], ctx) {
    const v = document.createElement("video");
    v.playsInline = true;
    let id, ac, rec, stream;
    function stop() {
        cancelAnimationFrame(id);
        v.pause();
        if (rec?.state === "recording") rec.stop();
        stream?.getTracks().forEach((t) => t.stop());
        if (ac && ac.state !== "closed") ac.close();
    }
    ctx.dispose(() => {
        stop();
        URL.revokeObjectURL(v.src);
    });
    function wait(event) {
        return new Promise((ok, no) => {
            v["on" + event] = ok;
            v.onerror = () => no(Error("Unsupported media file."));
        });
    }
    v.src = URL.createObjectURL(file);
    await wait("loadeddata");
    const W = v.videoWidth,
        H = v.videoHeight,
        d = v.duration;
    if (n === "Media Inspector" || n === "Video Inspector") {
        v.controls = true;
        ctx.show(v);
        return { duration: d, width: W, height: H, type: file.type, bytes: file.size };
    }
    if (!W || !H) throw Error("Choose a video with a picture track.");
    async function seek(t) {
        if (Math.abs(t - v.currentTime) < 0.0001) return;
        let pending = wait("seeked");
        v.currentTime = t;
        await pending;
    }
    if (n === "Video Thumbnails" || n === "Video to GIF") {
        let gif = n === "Video to GIF" ? require("gifenc").GIFEncoder() : null,
            w = gif ? 360 : 240,
            h = Math.round((H * w) / W),
            frames = gif ? Math.round(Math.min(y, d - x) * 8) : Math.floor(x),
            cols = gif ? 1 : 3;
        if (frames < 1 || frames > (gif ? 120 : 36) || x < 0 || !isFinite(frames))
            throw Error("Use up to 15 seconds or 36 thumbnails.");
        let g = surface(w * cols, gif ? h : h * Math.ceil(frames / cols));
        for (let i = 0; i < frames; i++) {
            if (!ctx.active()) return;
            await seek(gif ? x + i / 8 : (d * i) / frames);
            g.drawImage(v, (i % cols) * w, gif ? 0 : Math.floor(i / cols) * h, w, h);
            if (gif) frame(g, 125, gif);
        }
        if (!gif) return send(g, ctx);
        ctx.save(finish(gif), "clip.gif");
        return frames + " GIF frames";
    }
    let start = n === "Trim Video" ? x : 0,
        end = n === "Trim Video" && y ? y : d,
        speed = n === "Video Speed" ? x : 1,
        rot = n === "Video Rotate" ? +x : 0;
    if (start < 0 || start >= end || end > d || speed < 0.25 || speed > 4)
        throw Error("Check the clip range and playback speed.");
    let sw = W,
        sh = H;
    if (n === "Video Crop") {
        let [a, b] = x.split(":").map(Number);
        sw = Math.min(W, (H * a) / b);
        sh = Math.min(H, (W * b) / a);
    }
    let w = n === "Video Resize" ? x : n === "Video Compress" ? Math.min(W, x) : sw,
        h = n === "Video Resize" ? y : (sh * w) / sw;
    if (rot % 180) [w, h] = [h, w];
    let g = surface(2 * Math.round(w / 2), 2 * Math.round(h / 2));
    w = g.canvas.width;
    h = g.canvas.height;
    await seek(start);
    if (!ctx.active()) return;
    v.playbackRate = speed;
    stream = g.canvas.captureStream(30);
    if (n !== "Mute Video") {
        ac = new AudioContext();
        let dest = ac.createMediaStreamDestination();
        ac.createMediaElementSource(v).connect(dest);
        stream.addTrack(dest.stream.getAudioTracks()[0]);
        await ac.resume();
    }
    try {
        rec = recorder(
            stream,
            n === "Video Converter" ? x : "auto",
            ctx,
            n === "Video Compress" ? y * 1000 : undefined,
        );
        const cancel = document.createElement("button");
        cancel.className = "secondaryButton";
        cancel.textContent = "Finish recording";
        ctx.show(cancel);
        ctx.show(g.canvas);
        await new Promise((ok, no) => {
            function done() {
                stop();
                cancel.remove();
                ok();
            }
            cancel.onclick = done;
            v.onended = done;
            ctx.dispose(done);
            function draw() {
                if (v.currentTime >= end || v.ended) return done();
                g.save();
                g.translate(w / 2, h / 2);
                g.rotate((rot * Math.PI) / 180);
                if (n === "Video Rotate" && y !== "None")
                    g.scale(y === "Horizontal" ? -1 : 1, y === "Vertical" ? -1 : 1);
                let a = rot % 180 ? h : w,
                    b = rot % 180 ? w : h;
                g.drawImage(v, (W - sw) / 2, (H - sh) / 2, sw, sh, -a / 2, -b / 2, a, b);
                g.restore();
                id = requestAnimationFrame(draw);
            }
            rec.start(1000);
            draw();
            v.play().catch(no);
        });
        return "Recording complete.";
    } finally {
        stop();
    }
}

module.exports = (group) => {
    const t = group("Media"),
        u = group("Utilities");
    for (const [n, d, a] of [
        [
            "Tone Generator",
            "Preview a waveform at a chosen frequency and export WAV.",
            ["#Frequency Hz=440", ["Wave", "Sine", "Triangle", "Square", "Saw"]],
        ],
        [
            "White / Pink / Brown Noise",
            "Create a short clip of white, pink or brown noise.",
            ["#Seconds=10", ["Color", "White", "Pink", "Brown"]],
        ],
        [
            "Metronome",
            "Generate timed clicks with a downbeat accent.",
            ["#Seconds=30", "#BPM=100", "#Beats per bar=4"],
        ],
        [
            "Frequency Sweep",
            "Sweep smoothly between two test frequencies.",
            ["#Seconds=5", "#Start Hz=100", "#End Hz=1200"],
        ],
        [
            "Binaural Beats",
            "Generate separate left and right tones in a stereo WAV.",
            ["#Seconds=10", "#Left Hz=220", "#Right Hz=226"],
        ],
        ["DTMF Tone Generator", "Turn keypad input into a sequence of dual-frequency tones.", ["Keys=123#"]],
    ])
        (n === "Tone Generator" || n === "White / Pink / Brown Noise" || n === "Metronome" ? u : t)(
            n,
            d,
            n === "Tone Generator" ? ["#Seconds=5", ...a] : a,
            (values, ctx) => synth(values, ctx, n),
        );
    for (const [n, d, a = []] of [
        ["Audio Inspector", "Read decoded channel count, duration and sample rate."],
        ["Audio Waveform", "Draw a waveform from the first audio channel and save a PNG."],
        ["Audio Spectrogram", "Plot a frequency heatmap and locate the strongest visible bin."],
        ["Extract Audio", "Decode the soundtrack of a supported video into WAV."],
        ["Audio Volume", "Scale the signal level and preview the resulting WAV.", ["#Volume %=80"]],
        [
            "Audio Fade",
            "Fade the beginning and end over separate durations.",
            ["#Fade in seconds=1", "#Fade out seconds=1"],
        ],
        ["Audio Speed", "Change playback speed and pitch together.", ["#Speed=1.25"]],
        ["Audio Tempo", "Stretch or shorten audio while maintaining pitch.", ["#Tempo=1.25"]],
        ["Audio Pitch", "Shift pitch without changing clip length.", ["#Semitones=2"]],
        ["Reverse Audio", "Reverse the sample order in each channel."],
        ["Normalize Audio", "Scale the highest peak to a target level in dBFS.", ["#Peak dBFS=-1"]],
        [
            "Remove Silence",
            "Remove quiet blocks below a chosen amplitude threshold.",
            ["#Threshold dBFS=-45"],
        ],
        [
            "Stereo to Mono",
            "Mix channels to mono, duplicate mono or swap left and right.",
            [["Output", "Mono", "Stereo", "Swap"]],
        ],
        [
            "Audio Converter",
            "Resample supported audio or video tracks to 16, 24 or 32-bit PCM WAV.",
            ["#Sample rate Hz=44100", ["PCM bit depth", "16", "24", "32"]],
        ],
        [
            "Audio Joiner",
            "Join clips in selection order with a gap or crossfade.",
            ["#Gap seconds (negative for crossfade)=0"],
        ],
    ])
        t(
            n,
            d,
            [
                n === "Extract Audio"
                    ? video
                    : n === "Audio Converter"
                      ? any
                      : n === "Audio Joiner"
                        ? "+Clips=audio/*"
                        : audio,
                ...a,
            ],
            (v, ctx) => audioEdit(n, v, ctx),
        );
    for (const [n, d, a = []] of [
        ["Media Inspector", "Preview a media file and inspect its dimensions, duration and size."],
        ["Video Inspector", "Check video dimensions and play the source recording."],
        [
            "Trim Video",
            "Record a new video between two timestamps in real time.",
            ["#Start seconds=0", "#End (0 for full length)=0"],
        ],
        ["Video Thumbnails", "Build a contact sheet from equally spaced video frames.", ["#Frames=9"]],
        [
            "Video to GIF",
            "Encode up to 15 seconds of video as an animated GIF.",
            ["#Start seconds=0", "#Duration seconds=3"],
        ],
        [
            "Video Crop",
            "Reframe a video around its center for a chosen aspect ratio.",
            [["Ratio", "1:1", "9:16", "4:5", "16:9"]],
        ],
        [
            "Video Compress",
            "Re-encode video at a limited width and target bitrate.",
            ["#Max width=720", "#Kbps=800"],
        ],
        ["Video Resize", "Record a copy at your requested frame dimensions.", ["#Width=640", "#Height=360"]],
        ["Mute Video", "Save a new video without the audio track."],
        [
            "Video Rotate",
            "Turn every frame by a quarter, half or three-quarter rotation.",
            [
                ["Degrees", "90", "180", "270", "0"],
                ["Flip", "None", "Horizontal", "Vertical"],
            ],
        ],
        ["Video Speed", "Record at a new speed with browser pitch correction.", ["#Speed=1.5"]],
        [
            "Video Converter",
            "Re-encode in real time using a container supported by this browser.",
            [["Format", "video/webm", "video/mp4"]],
        ],
    ])
        t(n, d, [n === "Media Inspector" ? any : video, ...a], (v, ctx) => videoEdit(n, v, ctx));
    for (const [n, d, field] of [
        [
            "Screen Recorder",
            "Choose a display surface and record it with optional system audio.",
            "?Include system audio",
        ],
        ["Webcam Recorder", "Record from the camera with an optional microphone track.", "?Microphone=1"],
        [
            "Voice Recorder",
            "Record microphone audio and play it back before saving.",
            "Label=Voice recording",
        ],
    ])
        t(n, d, [field], null, { mount: (ui) => recordUI(n, ui) });
};
