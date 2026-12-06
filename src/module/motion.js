// What the styles cannot do in CSS alone: Aurora's fallback and its pointer light, and a gauge that
// moves from its last reading when a render replaces it.

const LIT_LIMIT = 12;
const GAUGES = ".gauge > i, .g > i, .track > .fill";
const GAUGE_KEYS = ["applicationPart", "characteristic", "derived", "programmeId", "itemId", "tab"];

/** True when core runs in low performance mode or without blur, which Aurora answers with its opaque fallback. */
export function lowEffects() {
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

/** Attaches the pointer light's one delegated listener while the style is Aurora, and removes it otherwise. */
export function wirePointerLight(on) {
    document.removeEventListener("pointermove", onPointer);
    if ( on ) document.addEventListener("pointermove", onPointer, { passive: true });
}

const readings = new WeakMap();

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

/** Animates every gauge whose reading changed since this window's last render, keyed on where it sits. */
export function carryGauges(app, element) {
    if ( !element?.classList?.contains("mgt2") ) return;
    const before = readings.get(app);
    const now = new Map();
    const moving = !!before && !!document.body.className.match(/\bmgt2-style-(?!vellum)/);
    const seen = new Map();
    for ( const el of element.querySelectorAll(GAUGES) ) {
        const value = el.style.getPropertyValue("--g").trim();
        if ( !Number.isFinite(parseFloat(value)) ) continue;
        const base = gaugeKey(el, element);
        const n = seen.get(base) ?? 0;
        seen.set(base, n + 1);
        const key = `${base}#${n}`;
        now.set(key, value);
        const old = before?.get(key);
        if ( !moving || (old === undefined) || (old === value) ) continue;
        const timing = gaugeTiming(el);
        if ( timing ) el.animate([{ width: old }, { width: value }], timing);
    }
    readings.set(app, now);
}
