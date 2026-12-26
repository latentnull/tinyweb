import { animate } from "animejs";
import { createElement, Pause, Play } from "lucide";
import { createRing } from "./ringArt.js";

const byId = (id) => document.getElementById(id);
const narrow = matchMedia("(max-width: 860px) and (orientation: portrait)");
const reduced = matchMedia("(prefers-reduced-motion: reduce)");

export function buildModel(categories, select, renderScene, showFinder) {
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
        hover = -1;
    let paused = false,
        visible = false,
        frame = 0,
        target = null;
    let sceneAnimation,
        lastFrame = 0,
        destination = 0;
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

    // One tab stop for the ring, with the same sectors available by pointer or keyboard.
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
        const i = sector(point(e));
        if (hover !== i && document.activeElement !== control) highlight(i);
        orbit.classList.toggle("overArc", i >= 0);
    };
    orbit.onpointerleave = () => {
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
        frame = requestAnimationFrame((now) => {
            frame = 0;
            if (!visible) return;
            const dt = Math.min(40, now - lastFrame);
            lastFrame = now;
            const delta = destination - position;
            position += delta * (1 - Math.exp(-dt / 65));
            if (paused || reduced.matches || Math.abs(delta) < 0.001) position = destination;
            else repaint();
            art.paint(clock.phase, position, document.activeElement === control ? selected : -1);
        });
    }
    new MutationObserver(() => {
        if (visible) {
            art.resize(orbit.offsetWidth);
            repaint();
        }
    }).observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
    const cycle = animate(clock, {
        phase: 2 * Math.PI,
        duration: 56000,
        loop: true,
        ease: "linear",
        autoplay: false,
        onUpdate: repaint,
    });
    function syncMotion() {
        cycle.speed = reduced.matches ? 0.25 : 1;
        if (paused || !visible || document.hidden || document.querySelector("dialog[open]")) cycle.pause();
        else cycle.play();
        stage.classList.toggle("still", paused || reduced.matches);
        motion.replaceChildren(glyph(paused ? Play : Pause));
        motion.setAttribute("aria-label", paused ? "Play animation" : "Pause animation");
        motion.title = motion.getAttribute("aria-label");
        repaint();
    }
    motion.onclick = () => {
        paused = !paused;
        syncMotion();
    };
    reduced.onchange = () => {
        syncMotion();
    };
    document.addEventListener("visibilitychange", syncMotion);
    document.querySelectorAll("dialog").forEach((d) => d.addEventListener("toggle", syncMotion));

    function changeScene(index, immediate = false) {
        const prev = current;
        showFinder(index === 0);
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
        selected = Math.max(0, index - 1);
        if (document.activeElement === control) chooseSector(selected);
        else highlight(-1);
        sceneAnimation?.cancel();
        const motionEnabled = !paused && !reduced.matches && !immediate;
        const offset = prev < index ? 18 : -18;
        function enter() {
            if (!index) {
                announce.textContent = "File finder";
                return;
            }
            renderScene(category.name, index);
            scene.scrollTop = 0;
            announce.textContent = category.name + ", category " + index + " of " + last;
            if (motionEnabled) {
                sceneAnimation = scene.animate(
                    [
                        { opacity: 0, transform: "translateY(" + offset + "px)" },
                        { opacity: 1, transform: "none" },
                    ],
                    { duration: 210, easing: "cubic-bezier(.18,.72,.25,1)" },
                );
            }
        }
        if (motionEnabled && prev > 0 && index) {
            const exit = (sceneAnimation = scene.animate(
                [
                    { opacity: 1, transform: "none" },
                    { opacity: 0, transform: "translateY(" + -offset + "px)" },
                ],
                { duration: 115, easing: "ease-in", fill: "forwards" },
            ));
            exit.onfinish = () => {
                if (sceneAnimation !== exit) return;
                exit.cancel();
                enter();
            };
        } else enter();
    }

    function followScroll(immediate = false) {
        if (!visible) return;
        const progress = Math.max(0, Math.min(last, window.scrollY / step));
        const index = Math.round(progress);
        if (current !== index) changeScene(index, immediate);
        destination = paused || reduced.matches ? index : progress;
        if (immediate) position = destination;
        if (target !== null && Math.abs(progress - target) < 0.01) target = null;
        repaint();
    }
    function jump(index, immediate = false) {
        const next = Math.max(0, Math.min(last, index));
        // Keep full native scrolling. Keys jump to an exact stop.
        const instant = immediate || paused || reduced.matches || Math.abs(current - next) > 1;
        target = instant ? null : next;
        window.scrollTo({ top: step * next, behavior: instant ? "instant" : "smooth" });
        if (instant) followScroll(immediate);
    }
    const next = () => jump((target ?? current) + 1);
    const previous = () => jump((target ?? current) - 1);
    let scrollPending = false;
    window.addEventListener(
        "scroll",
        () => {
            if (scrollPending) return;
            scrollPending = true;
            requestAnimationFrame(() => {
                scrollPending = false;
                followScroll();
            });
        },
        { passive: true },
    );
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
            event.target.closest("input,textarea,select,[contenteditable],.siteHeader") ||
            (event.target.closest("#picker") && event.key !== "Home" && event.key !== "End")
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
        finder: () => jump(0, true),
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
            highlight(-1);
            syncMotion();
        },
    };
}
