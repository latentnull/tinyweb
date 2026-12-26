import { animate } from "animejs";
import { createElement, Pause, Play } from "lucide";
import { createRing } from "./ringArt.js";

const byId = (id) => document.getElementById(id);
const narrow = matchMedia("(max-width: 860px) and (orientation: portrait)");
const reduced = matchMedia("(prefers-reduced-motion: reduce)");
const twoDigits = (n) => String(n).padStart(2, "0");

export function buildModel(categories, select, renderScene) {
    const home = byId("home"),
        stage = byId("experience"),
        orbit = byId("orbit");
    const scene = byId("scene"),
        motion = byId("motion"),
        control = byId("ringControl");
    const art = createRing(
        byId("rings"),
        categories.map((c) => c.color),
    );
    const hint = byId("modelHint"),
        announce = byId("announce");
    const last = categories.length;
    const clock = { phase: 0 };
    let current = -1,
        step = 1,
        position = 0,
        pointer = null,
        hover = -1;
    let paused = reduced.matches,
        visible = false,
        frame = 0,
        target = null;
    let sceneAnimation;
    let selected = 0;
    const glyph = (shape) => createElement(shape, { "aria-hidden": "true" });

    function highlight(index) {
        hover = index;
        const category = categories[index];
        hint.textContent = category
            ? category.name + " · " + category.count + " tool" + (category.count === 1 ? "" : "s")
            : "";
        if (category) hint.style.setProperty("--hover", category.color);
        repaint();
    }

    // One tab stop for the ring, with the same 14 sectors available by pointer or keyboard.
    function chooseSector(index) {
        selected = (index + last) % last;
        control.setAttribute("aria-label", categories[selected].name + " tools");
        highlight(selected);
    }
    control.onfocus = () => chooseSector(selected);
    control.onblur = () => highlight(-1);
    control.onclick = () => select(categories[selected].name);
    control.onkeydown = (e) => {
        if (e.key !== "ArrowLeft" && e.key !== "ArrowRight") return;
        e.preventDefault();
        chooseSector(selected + (e.key === "ArrowRight" ? 1 : -1));
    };
    function point(e) {
        const box = orbit.getBoundingClientRect();
        return {
            x: 1000 * ((e.clientX - box.left) / box.width - 0.5),
            y: 1000 * ((e.clientY - box.top) / box.height - 0.5),
        };
    }
    function sector({ x, y }) {
        const radius = Math.hypot(x, y);
        if (radius < 300 || radius > 475) return -1;
        return (Math.round((Math.atan2(x, -y) * last) / (2 * Math.PI)) + last) % last;
    }
    orbit.onpointermove = (e) => {
        pointer = point(e);
        const i = sector(pointer);
        if (hover !== i && document.activeElement !== control) highlight(i);
        orbit.classList.toggle("overArc", i >= 0);
        repaint();
    };
    orbit.onpointerleave = () => {
        pointer = null;
        highlight(document.activeElement === control ? selected : -1);
    };
    orbit.onclick = (e) => {
        if (e.target.closest("button")) return;
        const i = sector(point(e));
        if (i >= 0) {
            selected = i;
            select(categories[i].name);
        }
    };

    function repaint() {
        if (!visible || frame) return;
        frame = requestAnimationFrame(() => {
            frame = 0;
            if (visible) art.paint(clock.phase, position, current, hover, pointer);
        });
    }
    const cycle = animate(clock, {
        phase: 2 * Math.PI,
        duration: 56000,
        loop: true,
        ease: "linear",
        autoplay: false,
        onUpdate: repaint,
    });
    function syncMotion() {
        if (paused || !visible || document.hidden || document.querySelector("dialog[open]")) cycle.pause();
        else cycle.play();
        stage.classList.toggle("still", paused);
        motion.replaceChildren(glyph(paused ? Play : Pause));
        motion.setAttribute("aria-label", paused ? "Play animation" : "Pause animation");
        byId("motionLabel").textContent = paused ? "Motion off" : "Motion on";
        repaint();
    }
    motion.onclick = () => {
        paused = !paused;
        syncMotion();
    };
    reduced.onchange = () => {
        paused = reduced.matches;
        syncMotion();
    };
    document.addEventListener("visibilitychange", syncMotion);
    document.querySelectorAll("dialog").forEach((d) => d.addEventListener("toggle", syncMotion));

    function changeScene(index, immediate = false) {
        const prev = current;
        current = index;
        const category = categories[index - 1];
        if (
            scene.contains(document.activeElement) ||
            (index && byId("dropBox").contains(document.activeElement))
        ) {
            stage.focus({ preventScroll: true });
        }
        stage.classList.toggle("browsing", Boolean(index));
        stage.classList.toggle("fewTools", category?.count <= 2);
        byId("dropBox").inert = Boolean(index);
        scene.hidden = !index;
        stage.style.setProperty("--scene", category?.color || "#b5d4d1");
        byId("sceneNumber").textContent = twoDigits(index) + " / " + twoDigits(last);
        selected = Math.max(0, index - 1);
        if (document.activeElement === control) chooseSector(selected);
        else highlight(-1);
        byId("previousScene").disabled = index === 0;
        byId("nextScene").disabled = index === last;
        const explore = byId("explore");
        explore.querySelector("span").textContent =
            index === last ? "Back to start" : index ? "Next category" : "Scroll to explore";
        explore.classList.toggle("return", index === last);
        sceneAnimation?.cancel();
        if (index) {
            renderScene(category.name, index);
            scene.scrollTop = 0;
            announce.textContent = category.name + ", category " + index + " of " + last;
            if (!paused && !immediate) {
                sceneAnimation = animate(scene, {
                    opacity: [0, 1],
                    translateY: [prev < index ? 22 : -22, 0],
                    duration: 420,
                    ease: "outCubic",
                });
            } else {
                scene.style.opacity = "1";
                scene.style.transform = "";
            }
        } else {
            announce.textContent = "File finder";
        }
    }

    function followScroll(immediate = false) {
        if (!visible) return;
        const progress = Math.max(0, Math.min(last, window.scrollY / step));
        const index = Math.round(progress);
        if (current !== index) changeScene(index, immediate);
        position = paused ? index : progress;
        if (target !== null && Math.abs(progress - target) < 0.01) target = null;
        repaint();
    }
    function jump(index, immediate = false) {
        const next = Math.max(0, Math.min(last, index));
        // Keep full native scrolling. Buttons and keys jump to an exact stop.
        const instant = immediate || paused || Math.abs(current - next) > 1;
        target = instant ? null : next;
        window.scrollTo({ top: step * next, behavior: instant ? "instant" : "smooth" });
        if (instant) followScroll(immediate);
    }
    const next = () => jump((target ?? current) + 1);
    const previous = () => jump((target ?? current) - 1);
    byId("previousScene").onclick = previous;
    byId("nextScene").onclick = next;
    byId("explore").onclick = () => (current === last ? jump(0) : next());
    window.addEventListener("scroll", () => followScroll(), { passive: true });
    for (const event of ["touchstart", "wheel", "pointerdown"])
        window.addEventListener(
            event,
            () => {
                target = null;
            },
            { passive: true },
        );
    document.addEventListener("keydown", (event) => {
        if (
            !visible ||
            event.defaultPrevented ||
            event.metaKey ||
            event.ctrlKey ||
            event.altKey ||
            document.querySelector("dialog[open]") ||
            event.target.closest("input,textarea,select,[contenteditable],.siteHeader")
        )
            return;
        const action = {
            ArrowUp: previous,
            PageUp: previous,
            ArrowDown: next,
            PageDown: next,
            Home: () => jump(0),
            End: () => jump(last),
        }[event.key];
        if (typeof action === "function") {
            event.preventDefault();
            action();
        }
    });

    function size() {
        const area = stage.querySelector(".orbitLayout");
        const d = orbit.offsetWidth;
        const small = narrow.matches
            ? Math.min(area.clientHeight * 0.39, area.clientWidth * 0.72)
            : area.clientWidth * 0.47;
        stage.style.setProperty("--normalScale", Math.min(0.89, small / d));
        stage.style.setProperty("--largeScale", Math.min(0.89, (area.clientHeight * 0.5) / d));
        art.resize(d);
        step = Math.max(220, Math.round(stage.clientHeight * 0.72));
        home.style.height = stage.clientHeight + step * last + "px";
    }
    let lastWidth = 0;
    new ResizeObserver(() => {
        if (!visible) return;
        const width = stage.offsetWidth;
        if (lastWidth === width && stage.clientHeight === home.offsetHeight - last * step) return;
        lastWidth = width;
        const saved = window.scrollY / step;
        size();
        window.scrollTo(0, step * saved);
        followScroll(true);
    }).observe(stage);
    return {
        current: () => Math.max(0, current),
        show(index, restore) {
            visible = true;
            selected = 0;
            size();
            lastWidth = stage.offsetWidth;
            jump(restore ? (history.state?.scene ?? index) : index, true);
            syncMotion();
        },
        hide() {
            visible = false;
            pointer = null;
            highlight(-1);
            syncMotion();
        },
    };
}
