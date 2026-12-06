// What the styles cannot do in CSS alone: Aurora's fallback, pointer light and state glow, and what must
// carry a reading across a render: a gauge, a hit, a counter, the open tab.

const LIT_LIMIT = 12;
const GAUGES = ".gauge > i, .g > i, .track > .fill";
const GAUGE_KEYS = ["applicationPart", "characteristic", "derived", "programmeId", "itemId", "tab"];
// Core raises a window on a press and folds or unfolds it on a click or a double click, with no hook for either.
const FRONT_EVENTS = ["pointerdown", "click", "dblclick"];
const PROBE_DELAY = 1500;
const PROBE_FRAMES = 90;
const PROBE_LIMIT = 25;

let slow = false;
let probed = false;
let probeTimer = 0;
let probeRun = 0;

/** True when core runs in low performance mode or without blur, or the frame-time probe found this client too slow. */
export function lowEffects() {
    if ( slow ) return true;
    try {
        const mode = game.settings.get("core", "performanceMode");
        if ( mode === CONST.CANVAS_PERFORMANCE_MODES.LOW ) return true;
        return !!game.settings.get("core", "experimental")?.noBlur;
    } catch {
        return document.body.classList.contains("performance-low");
    }
}

let pending = null;
let frame = 0;

function paintLight() {
    frame = 0;
    const ev = pending;
    pending = null;
    if ( !ev?.target?.closest ) return;
    let el = ev.target.closest(".mgt2");
    if ( !el ) return;
    el = ev.target;
    for ( let depth = 0; el && depth < LIT_LIMIT; depth++, el = el.parentElement ) {
        if ( el.classList.contains("application") ) break;
        if ( getComputedStyle(el).getPropertyValue("--mgt2-lit").trim() !== "1" ) continue;
        const r = el.getBoundingClientRect();
        el.style.setProperty("--mx", `${Math.round(ev.clientX - r.left)}px`);
        el.style.setProperty("--my", `${Math.round(ev.clientY - r.top)}px`);
    }
}

function onPointer(ev) {
    pending = ev;
    if ( !frame ) frame = requestAnimationFrame(paintLight);
}

const windows = () => document.querySelectorAll(".mgt2.application");

// Foundry keeps the front window in a private field and marks it with its z-index alone.
function markBehind(clear = false) {
    const open = [...windows()].filter(el => !el.matches(".minimized, .minimizing"));
    const z = el => parseInt(el.style.zIndex) || 0;
    const top = open.reduce((a, el) => (!a || (z(el) > z(a))) ? el : a, null);
    for ( const el of windows() ) el.classList.toggle("mgt2-behind", !clear && !!top && (el !== top) && open.includes(el));
}

const probeActive = () => !slow && !probed && !lowEffects() && !document.hidden
    && document.body.classList.contains("mgt2-style-aurora") && !!document.querySelector(".mgt2.application");

function sampleFrames(run, onSlow) {
    const gaps = [];
    let last = 0;
    const tick = now => {
        if ( run !== probeRun ) return;
        if ( !probeActive() || (last && (now - last > 1000)) ) return void (probeRun++);
        if ( last ) gaps.push(now - last);
        last = now;
        if ( gaps.length < PROBE_FRAMES ) return void requestAnimationFrame(tick);
        probeRun++;
        probed = true;
        if ( gaps.sort((a, b) => a - b)[gaps.length >> 1] <= PROBE_LIMIT ) return;
        slow = true;
        onSlow();
    };
    requestAnimationFrame(tick);
}

function scheduleProbe(onSlow) {
    if ( probeTimer || !probeActive() ) return;
    probeTimer = setTimeout(() => {
        probeTimer = 0;
        if ( probeActive() ) sampleFrames(++probeRun, onSlow);
    }, PROBE_DELAY);
}

/** Reads the frame-time probe's verdict, and with `reset` clears it and stops any sample under way. */
export function probeState(reset = false) {
    const state = { slow, probed };
    if ( reset ) {
        slow = probed = false;
        clearTimeout(probeTimer);
        probeTimer = 0;
        probeRun++;
    }
    return state;
}

// Aurora's glow follows the sheet's subject: its lowest gauge at or under 50 % warns, at or under 25 % is danger.
function markState(el, clear = false) {
    if ( !el?.matches?.(".mgt2.application") ) return;
    let low = Infinity;
    if ( !clear ) {
        for ( const g of el.querySelectorAll(STATE_GAUGES) ) {
            const v = parseFloat(g.style.getPropertyValue("--g"));
            if ( Number.isFinite(v) ) low = Math.min(low, v);
        }
    }
    const state = (low <= DANGER_AT) ? "danger" : (low <= WARN_AT) ? "warn" : null;
    if ( state ) el.dataset.mgt2State = state;
    else delete el.dataset.mgt2State;
}

const hookIds = [];

/** Wires the mark on covered windows under Keel and Aurora and, under Aurora alone, the pointer light, the state mark and the probe. */
export function wirePointerLight(style, onSlow) {
    const aurora = style === "aurora";
    const front = aurora || (style === "keel");
    document.removeEventListener("pointermove", onPointer);
    for ( const type of FRONT_EVENTS ) document.removeEventListener(type, onDown, true);
    for ( const [name, id] of hookIds.splice(0) ) Hooks.off(name, id);
    markBehind(!front);
    for ( const el of windows() ) markState(el, !aurora);
    if ( !front ) return;
    if ( aurora ) document.addEventListener("pointermove", onPointer, { passive: true });
    for ( const type of FRONT_EVENTS ) document.addEventListener(type, onDown, true);
    hookIds.push(["renderApplicationV2", Hooks.on("renderApplicationV2", (app, element) => {
        markBehind();
        if ( !aurora ) return;
        markState(element);
        scheduleProbe(onSlow);
    })]);
    hookIds.push(["closeApplicationV2", Hooks.on("closeApplicationV2", () => requestAnimationFrame(() => markBehind()))]);
}

function onDown() {
    requestAnimationFrame(() => markBehind());
}

const STYLES = /\bmgt2-style-(keel|palimpsest|aurora)\b/;
const COUNTERS = [
    ["tile", ".char[data-characteristic] .cur"],
    ["hull", '.spacecraft .mgt2-header [data-stat="hull"] dd'],
    ["fuel", '.spacecraft .mgt2-header [data-stat="fuel"] dd'],
    ["cargo", '.spacecraft .mgt2-header [data-stat="cargo"] dd']
];
const STATE_GAUGES = ".char:not(.spent) .g > i, .track.pool > .fill";
const WARN_AT = 50;
const DANGER_AT = 25;

const readings = new WeakMap();
const rolls = new WeakMap();
const observed = new WeakSet();
const slides = new WeakMap();

const styleOf = () => document.body.className.match(STYLES)?.[1] ?? null;
const tokenMs = (el, name) => Math.max(0, parseFloat(getComputedStyle(el).getPropertyValue(name)) || 0);
const token = (el, name, fallback) => getComputedStyle(el).getPropertyValue(name).trim() || fallback;

function gaugeKey(el, root) {
    const path = [];
    for ( let x = el.parentElement; x && x !== root; x = x.parentElement ) {
        const id = GAUGE_KEYS.map(k => x.dataset[k]).find(v => v);
        if ( id ) path.push(id);
    }
    return path.reverse().join("/");
}

// The styles that move carry a gauge from its last reading; Vellum draws the new value at once, as before.
function gaugeTiming(el) {
    const cs = getComputedStyle(el);
    if ( !(parseFloat(cs.getPropertyValue("--d3")) > 0) ) return null;
    const props = cs.transitionProperty.split(",").map(s => s.trim());
    const at = props.indexOf("width");
    if ( at >= 0 ) {
        const pick = list => { const all = list.split(/,(?![^(]*\))/); return all[at % all.length].trim(); };
        const duration = parseFloat(pick(cs.transitionDuration)) * 1000;
        if ( duration > 0 ) return { duration, easing: pick(cs.transitionTimingFunction) };
    }
    return { duration: parseFloat(cs.getPropertyValue("--d3")), easing: cs.getPropertyValue("--ease").trim() || "ease" };
}

// A tile reacts once: Keel sinks and springs back, Palimpsest lands on its plate, Aurora pulses its edge.
function hitTile(tile, style, drop) {
    const ms = tokenMs(tile, "--d3");
    if ( !ms ) return;
    const ease = token(tile, "--ease", "ease-out");
    if ( style === "aurora" ) {
        tile.dataset.mgt2Hit = drop ? "down" : "up";
        const peak = drop ? 1 : 0.5;
        const pulse = tile.animate([{ opacity: 0, easing: ease }, { opacity: peak, offset: 0.2, easing: ease }, { opacity: 0 }],
            { duration: ms, pseudoElement: "::after" });
        const clear = () => { if ( tile.dataset.mgt2Hit ) delete tile.dataset.mgt2Hit; };
        pulse.addEventListener("finish", clear);
        pulse.addEventListener("cancel", clear);
        return;
    }
    const keel = style === "keel";
    const to = keel ? `0 ${drop ? 2 : -1}px` : `${drop ? 4 : -2}px ${drop ? 4 : -2}px`;
    tile.animate([{ translate: "0 0", easing: ease }, { translate: to, offset: 0.16, easing: keel ? token(tile, "--spring", ease) : ease }, { translate: "0 0" }],
        { duration: ms });
}

function stopRolls(app) {
    for ( const end of [...(rolls.get(app) ?? [])] ) end();
}

// The number counts to the rendered one over `--d3` and the original string is put back at the end.
function countTo(app, node, from, to, style) {
    const host = node.parentElement;
    const ms = tokenMs(host, "--d3");
    if ( !ms || !host.checkVisibility() ) return;
    const shown = node.nodeValue;
    const places = (shown.split(".")[1] ?? "").trim().length;
    const prior = host.style.fontVariantNumeric;
    const active = rolls.get(app) ?? new Set();
    rolls.set(app, active);
    const t0 = performance.now();
    let raf = 0;
    let timer = 0;
    const end = () => {
        cancelAnimationFrame(raf);
        clearTimeout(timer);
        active.delete(end);
        node.nodeValue = shown;
        host.style.fontVariantNumeric = prior;
        if ( !host.getAttribute("style") ) host.removeAttribute("style");
    };
    const show = p => {
        const at = (style === "keel") ? Math.floor(p * 8) / 8 : 1 - (1 - p) ** 3;
        node.nodeValue = shown.replace(/\d+(\.\d+)?/, (from + (to - from) * at).toFixed(places));
    };
    const tick = now => {
        const p = (now - t0) / ms;
        if ( (p >= 1) || !node.isConnected ) return end();
        show(p);
        raf = requestAnimationFrame(tick);
    };
    active.add(end);
    host.style.fontVariantNumeric = "tabular-nums";
    show(0);
    raf = requestAnimationFrame(tick);
    timer = setTimeout(end, ms + 80);
}

function numberNode(el) {
    const walk = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
    for ( let n = walk.nextNode(); n; n = walk.nextNode() ) {
        if ( /^\s*\d+(\.\d+)?\s*$/.test(n.nodeValue) ) return n;
        if ( n.nodeValue.trim() ) return null;
    }
    return null;
}

// A tab that gained `active` takes a short cue; a re-render replaces the section and never reaches here.
function cueTab(tab) {
    const ms = tokenMs(tab, "--d2");
    if ( !ms || tab.closest(".mgt2-opening") ) return;
    const done = () => {
        tab.classList.remove("mgt2-tab-in");
        tab.removeEventListener("animationend", onEnd);
    };
    const onEnd = event => { if ( event.target === tab ) done(); };
    tab.classList.add("mgt2-tab-in");
    tab.addEventListener("animationend", onEnd);
    setTimeout(done, ms + 120);
}

// FLIP: under Keel the key that opens travels from the box of the one that closed.
function slideKey(records) {
    const style = styleOf();
    if ( !style ) return;
    const lost = new Map();
    const gained = new Map();
    for ( const { target: el, oldValue } of records ) {
        const was = !!oldValue?.split(/\s+/).includes("active");
        const now = el.classList.contains("active");
        if ( el.matches?.(".tab") ) {
            if ( !was && now ) cueTab(el);
            continue;
        }
        if ( (style !== "keel") || !el.matches?.("nav.horizontal-tabs a.item") ) continue;
        if ( was && !now ) lost.set(el.parentElement, el);
        else if ( !was && now ) gained.set(el.parentElement, el);
    }
    for ( const [nav, key] of gained ) {
        const from = lost.get(nav);
        const ms = tokenMs(key, "--d2");
        if ( !from || !ms ) continue;
        const dx = from.getBoundingClientRect().left - key.getBoundingClientRect().left;
        slides.get(nav)?.cancel();
        if ( !dx ) continue;
        slides.set(nav, key.animate([{ transform: `translateX(${dx}px)`, zIndex: 1 }, { transform: "none", zIndex: 1 }],
            { duration: ms, easing: token(key, "--ease", "ease") }));
    }
}

const LAND_LIMIT = 3000;
const LAND_CEILING = 1500;
const fresh = new Set();

/** Remembers a message created just now: the first card drawn for it lands, and no later render does. */
export function noteMessage(message) {
    fresh.add(message.id);
    setTimeout(() => fresh.delete(message.id), LAND_LIMIT);
}

/** Marks the roll card of a message noted by `noteMessage` until its animations settle or 1.5 s pass. */
export function landCard(message, html) {
    if ( !fresh.delete(message.id) || !styleOf() ) return;
    if ( document.body.classList.contains("mgt2-motion-reduced") || matchMedia("(prefers-reduced-motion: reduce)").matches ) return;
    const card = html.querySelector(".mgt2.card:has(.xres)");
    if ( !card ) return;
    card.classList.add("mgt2-landing");
    const done = () => card.classList.remove("mgt2-landing");
    const settle = tries => {
        if ( !card.isConnected && (tries < 5) ) return void requestAnimationFrame(() => settle(tries + 1));
        const running = card.getAnimations({ subtree: true }).filter(a => a instanceof CSSAnimation);
        Promise.allSettled(running.map(a => a.finished)).then(done);
    };
    requestAnimationFrame(() => settle(0));
    setTimeout(done, LAND_CEILING);
}

/** Carries every reading across a render: animates a gauge that moved, reacts and counts a changed value, and arms the tab strip. */
export function carryReadings(app, element, context, options) {
    if ( !element?.classList?.contains("mgt2") ) return;
    stopRolls(app);
    if ( !observed.has(element) ) {
        observed.add(element);
        new MutationObserver(slideKey).observe(element, { subtree: true, attributes: true, attributeFilter: ["class"], attributeOldValue: true });
    }
    const before = options?.isFirstRender ? undefined : readings.get(app);
    const now = { gauges: new Map(), values: new Map() };
    const style = styleOf();
    const moving = !!before && !!style;
    const seen = new Map();
    const rank = base => {
        const n = seen.get(base) ?? 0;
        seen.set(base, n + 1);
        return `${base}#${n}`;
    };
    for ( const el of element.querySelectorAll(GAUGES) ) {
        const value = el.style.getPropertyValue("--g").trim();
        if ( !Number.isFinite(parseFloat(value)) ) continue;
        const key = rank(gaugeKey(el, element));
        now.gauges.set(key, value);
        const old = before?.gauges.get(key);
        if ( !moving || (old === undefined) || (old === value) ) continue;
        const timing = gaugeTiming(el);
        if ( timing ) el.animate([{ width: old }, { width: value }], timing);
    }
    for ( const [name, selector] of COUNTERS ) {
        for ( const el of element.querySelectorAll(selector) ) {
            const node = numberNode(el);
            if ( !node ) continue;
            const value = parseFloat(node.nodeValue);
            const key = rank(`${name}:${gaugeKey(el, element)}`);
            now.values.set(key, value);
            const old = before?.values.get(key);
            if ( !moving || (old === undefined) || (old === value) ) continue;
            if ( name === "tile" ) hitTile(el.closest(".char"), style, value < old);
            countTo(app, node, old, value, style);
        }
    }
    readings.set(app, now);
}

/** Drops what a closed window remembered, so its next first render reacts to nothing. */
export function forgetReadings(app) {
    stopRolls(app);
    readings.delete(app);
}
