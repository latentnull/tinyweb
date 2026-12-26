const { surface, send, decode } = require("./imageWorkbench");
const day = 86400000,
    date = (x) => new Date(x).toISOString().slice(0, 10);
function span(ms) {
    let n = Math.floor(Math.abs(ms) / 1000);
    return (
        (ms < 0 ? "-" : "") +
        [Math.floor(n / 3600), Math.floor(n / 60) % 60, n % 60]
            .map((v) => String(v).padStart(2, "0"))
            .join(":")
    );
}
function duration(s) {
    return s.split("+").reduce((sum, part) => {
        const v = part.trim();
        if (/^\d+(:\d+){0,2}$/.test(v)) return sum + v.split(":").reduce((n, x) => 60 * n + Number(x), 0);
        if (!/^(\s*\d+\s*[dhms]\s*)+$/i.test(v)) throw Error("Use 2h 30m + 01:10:00.");
        return (
            sum +
            [...v.matchAll(/(\d+)\s*([dhms])/gi)].reduce(
                (n, [, a, u]) => n + a * { d: 86400, h: 3600, m: 60, s: 1 }[u.toLowerCase()],
                0,
            )
        );
    }, 0);
}
function clock({ inputs, button, output, cleanup }, name) {
    let timer,
        elapsed = 0,
        start,
        round = 0,
        ctx,
        laps = [];
    const write = output(),
        watch = name === "Stopwatch",
        pom = name === "Pomodoro Timer";
    function pause() {
        if (timer) {
            elapsed += performance.now() - start;
            clearInterval(timer);
            timer = null;
        }
    }
    function update() {
        const ms = elapsed + (timer ? performance.now() - start : 0),
            fields = inputs.map((b) => b.valueAsNumber);
        if (watch) {
            write(
                span(ms) + "." + String(Math.floor(ms / 10) % 100).padStart(2, "0") + "\n" + laps.join("\n"),
            );
            return;
        }
        let left = (pom ? fields[round % 8 === 7 ? 2 : round % 2] : fields[0] + fields[1] / 60) * 60000 - ms;
        if (left <= 0) {
            const tone = ctx.createOscillator(),
                gain = ctx.createGain();
            gain.gain.value = 0.07;
            tone.connect(gain).connect(ctx.destination);
            tone.start();
            tone.stop(ctx.currentTime + 0.35);
            if (!pom) {
                pause();
                elapsed = 0;
                write("Finished");
                return;
            }
            round++;
            elapsed = 0;
            start = performance.now();
            return;
        }
        write((pom ? (round % 2 ? "Break " : "Focus ") : "") + span(left + 999));
    }
    button("Start / resume", () => {
        if (timer) return;
        if (!watch) {
            if (
                inputs.some((x) => !Number.isFinite(x.valueAsNumber) || x.valueAsNumber < (pom ? 0.01 : 0)) ||
                !inputs.some((x) => x.valueAsNumber > 0)
            )
                throw Error("Choose a positive duration.");
            ctx ??= new AudioContext();
            ctx.resume();
        }
        start = performance.now();
        timer = setInterval(update, watch ? 50 : 250);
        update();
    });
    button("Pause", pause);
    if (watch)
        button("Lap", () => {
            laps.push(
                "Lap " + (laps.length + 1) + "  " + span(elapsed + (timer ? performance.now() - start : 0)),
            );
            update();
        });
    cleanup.push(() => {
        pause();
        ctx?.close();
    });
}
module.exports = (group) => {
    const t = group("Utilities"),
        range = ["~From", "~Until"];
    t("Date Difference", "Measure calendar days and complete weeks between dates.", range, ([a, b]) => {
        let days = (Date.parse(b) - Date.parse(a)) / day;
        return { days, weeks: Math.trunc(days / 7), remainingDays: days % 7 };
    });
    const local = "^Date and time",
        format = (v, z) =>
            new Intl.DateTimeFormat(undefined, { timeZone: z, dateStyle: "full", timeStyle: "long" }).format(
                v,
            );
    t(
        "Time Zone Converter",
        "View a local date and time in another IANA time zone.",
        [local, "Target zone=America/New_York"],
        ([s, z]) => format(new Date(s), z),
    );
    for (const n of ["World Clock", "Countdown"])
        t(
            n,
            n === "World Clock"
                ? "Track local times across a list of IANA zones."
                : "Count down to a date and track elapsed time afterward.",
            n === "World Clock" ? ["Zones=UTC, Asia/Kolkata, America/New_York, Europe/London"] : [local],
            null,
            {
                mount({ inputs, output, button, cleanup, message }) {
                    let id;
                    const write = output();
                    function update() {
                        let s = inputs[0].value;
                        try {
                            write(
                                n === "World Clock"
                                    ? s
                                          .split(",")
                                          .map((z) => z.trim() + "  " + format(new Date(), z.trim()))
                                          .join("\n")
                                    : s
                                      ? span(Date.parse(s) - Date.now())
                                      : "Choose a date",
                            );
                        } catch (e) {
                            message(e.message, true);
                            clearInterval(id);
                        }
                    }
                    button("Start", () => {
                        clearInterval(id);
                        id = setInterval(update, 1000);
                        update();
                    });
                    cleanup.push(() => clearInterval(id));
                },
            },
        );
    t("Week Number", "Find the ISO week year, Monday, Sunday and ordinal day.", ["~Date"], ([s]) => {
        const d = new Date(s),
            m = +d - ((d.getUTCDay() + 6) % 7) * day,
            y = new Date(m + 3 * day).getUTCFullYear();
        return {
            year: y,
            week: Math.ceil(((m + 3 * day - Date.UTC(y, 0, 1)) / day + 1) / 7),
            dayOfYear: 1 + (d - Date.UTC(d.getUTCFullYear(), 0, 1)) / day,
            monday: date(m),
            sunday: date(m + 6 * day),
        };
    });
    t("ISO 8601 Formatter", "Express a local timestamp in ISO, UTC and Unix seconds.", [local], ([s]) => {
        let d = new Date(s);
        return { iso: d.toISOString(), utc: d.toUTCString(), unix: Math.floor(+d / 1000) };
    });
    t("Relative Time", "Describe the time from now to a local date in natural language.", [local], ([s]) => {
        let d = Date.parse(s) - Date.now(),
            [u, n] = Object.entries({
                year: 365 * day,
                month: 30 * day,
                day,
                hour: 3600000,
                minute: 60000,
                second: 1000,
            }).find(([, v]) => Math.abs(d) >= v) || ["second", 1000];
        return new Intl.RelativeTimeFormat().format(Math.round(d / n), u);
    });
    t(
        "Duration Calculator",
        "Add hours, minutes, seconds and clock durations.",
        ["Durations=1h 30m + 2:20:00"],
        ([s]) => {
            let seconds = duration(s);
            return { seconds, clock: span(seconds * 1000), iso: "PT" + seconds + "S" };
        },
    );
    t(
        "Working Days Calculator",
        "Count weekdays in an inclusive range, excluding specified holidays.",
        [...range, "Holidays (YYYY-MM-DD, separated by commas)"],
        ([a, b, s]) => {
            let skip = new Set(s.split(",").map((x) => x.trim())),
                count = 0;
            if (!b || a > b || Date.parse(b) - Date.parse(a) > 36600 * day)
                throw Error("Choose an ordered range up to 100 years.");
            for (let i = Date.parse(a); i <= Date.parse(b); i += day)
                if (new Date(i).getUTCDay() % 6 && !skip.has(date(i))) count++;
            return count;
        },
    );
    t(
        "Add / Subtract Days",
        "Move forward or backward by a signed number of calendar days.",
        ["~Date", "#Days=7"],
        ([s, n]) => date(Date.parse(s) + n * day),
    );
    t(
        "Age Calculator",
        "Calculate age in calendar years, months and days and find the next birthday.",
        ["~Birthday"],
        ([s]) => {
            let [y, m, d] = s.split("-").map(Number),
                today = new Date(),
                now = Date.UTC(today.getFullYear(), today.getMonth(), today.getDate()),
                years = today.getFullYear() - y;
            function at(n) {
                return Date.UTC(y, m - 1 + n, Math.min(d, new Date(Date.UTC(y, m + n, 0)).getUTCDate()));
            }
            if (at(years * 12) > now) years--;
            if (years < 0) throw Error("Enter a past birthday.");
            let months = 0;
            while (months < 11 && at(years * 12 + months + 1) <= now) months++;
            return {
                years,
                months,
                days: (now - at(years * 12 + months)) / day,
                nextBirthday: date(at((years + 1) * 12)),
            };
        },
    );
    for (const [n, d, a] of [
        ["Stopwatch", "Measure elapsed time with pause, resume and lap markers.", ["Label=Session"]],
        [
            "Countdown Timer",
            "Set a minutes and seconds alarm with pause and resume.",
            ["#Minutes=5", "#Seconds=0"],
        ],
        [
            "Pomodoro Timer",
            "Alternate timed focus periods with short and long breaks.",
            ["#Focus minutes=25", "#Short break=5", "#Long break=15"],
        ],
    ])
        t(n, d, a, null, { mount: (ui) => clock(ui, n) });
    for (const n of ["Wi-Fi QR Code", "Contact QR Code (vCard)"]) {
        const wifi = n === "Wi-Fi QR Code";
        t(
            n,
            wifi
                ? "Encode network details as a printable guest QR code."
                : "Share a name, phone number and email as a vCard QR image.",
            wifi
                ? ["SSID", "!Password", ["Security", "WPA", "WEP", "nopass"]]
                : ["Full name", "Phone", "Email"],
            async (a, ctx) => {
                const [s, b, c] = a.map((v) => v.replace(/[\\;,":]/g, "\\$&")),
                    value = wifi
                        ? "WIFI:T:" + c + ";S:" + s + ";P:" + b + ";;"
                        : "BEGIN:VCARD\r\nVERSION:3.0\r\nFN:" +
                          s +
                          "\r\nN:" +
                          s +
                          ";;;;\r\nTEL:" +
                          b +
                          "\r\nEMAIL:" +
                          c +
                          "\r\nEND:VCARD";
                const g = surface(512, 512);
                await require("qrcode").toCanvas(g.canvas, value, { width: 512 });
                return send(g, ctx);
            },
        );
    }
    t(
        "QR Scanner",
        "Scan a QR code with a camera or read one from a saved picture.",
        ["*QR image=image/*"],
        async ([f]) => {
            let g = await decode(f),
                { width, height } = g.canvas;
            return (
                require("jsqr")(g.getImageData(0, 0, width, height).data, width, height)?.data ||
                "No QR code detected."
            );
        },
        {
            action: "Read QR image",
            enhance({ inputs, button, block, cleanup, active, message }) {
                const area = block("benchPreview");
                let stream,
                    timeout,
                    request = 0;
                function stop() {
                    request++;
                    clearTimeout(timeout);
                    stream?.getTracks().forEach((t) => t.stop());
                    stream = null;
                    area.replaceChildren();
                }
                cleanup.push(stop);
                inputs[0].addEventListener("change", stop);
                button("Scan with camera", async () => {
                    stop();
                    const id = request;
                    const camera = await navigator.mediaDevices.getUserMedia({
                        video: { facingMode: { ideal: "environment" } },
                    });
                    if (id !== request || !active()) {
                        camera.getTracks().forEach((t) => t.stop());
                        return;
                    }
                    stream = camera;
                    const v = document.createElement("video");
                    v.srcObject = camera;
                    v.muted = true;
                    v.playsInline = true;
                    area.append(v);
                    button("Stop camera", stop, area);
                    try {
                        await v.play();
                    } catch (e) {
                        stop();
                        throw e;
                    }
                    if (id !== request) return;
                    const w = Math.min(800, v.videoWidth),
                        h = Math.round((w * v.videoHeight) / v.videoWidth),
                        g = surface(w, h);
                    async function scan() {
                        if (!active() || id !== request) return;
                        g.drawImage(v, 0, 0, w, h);
                        if (require("jsqr")(g.getImageData(0, 0, w, h).data, w, h)) {
                            const image = await require("./imageWorkbench").blob(g);
                            if (id !== request) return;
                            const data = new DataTransfer();
                            data.items.add(new File([image], "scan.png", { type: "image/png" }));
                            inputs[0].files = data.files;
                            stop();
                            inputs[0].dispatchEvent(new Event("input", { bubbles: true }));
                            inputs[0]
                                .closest(".toolCard")
                                .querySelector(".buttonRow button.actionButton")
                                .click();
                        } else timeout = setTimeout(scan, 200);
                    }
                    message("Point the camera at a QR code.");
                    scan();
                });
            },
        },
    );
    for (const [n, m] of [
        ["Barcode Generator", "CODE128"],
        ["EAN-13 Barcode", "EAN13"],
        ["UPC-A Barcode", "UPC"],
    ])
        t(
            n,
            "Create a printable " + m + " barcode and download a PNG.",
            [
                "Value",
                ...(n === "Barcode Generator" ? [["Format", m, "EAN13", "UPC", "EAN8", "CODE39"]] : []),
            ],
            ([s, v], ctx) => {
                if (s.length > 200) throw Error("Use up to 200 characters.");
                let g = surface(1, 1);
                require("jsbarcode")(g.canvas, s, { format: v || m });
                return send(g, ctx);
            },
        );
};
