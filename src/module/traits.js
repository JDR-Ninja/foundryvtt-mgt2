/** The trait registry, and the one field shape it types. */

const fields = foundry.data.fields;

// >>> generated — 150 entries over 131 names, 48 parameterised, across 7 families. Emitted whole
// from the trait extraction; edit the extraction and re-emit rather than patching a row here.
const REGISTRY = {
    animal: {
        "alarm": {label: "Alarm"},
        "amphibious": {label: "Amphibious"},
        "aquatic": {label: "Aquatic"},
        "armour": {label: "Armour", params: [{slot: "score", type: "positive"}, {slot: "conditionalScore", type: "positive", optional: true}, {slot: "condition", type: "text", optional: true}]},
        "bioelectricity": {label: "Bioelectricity", params: [{slot: "damage", type: "dice"}]},
        "camouflaged": {label: "Camouflaged"},
        "clever": {label: "Clever"},
        "composite": {label: "Composite", params: [{slot: "main", type: "count"}, {slot: "parts", type: "count"}], separator: "+"},
        "diseased": {label: "Diseased", params: [{slot: "difficulty", type: "difficulty"}, {slot: "damage", type: "dice", optional: true}, {slot: "effect", type: "text", optional: true}, {slot: "interval", type: "interval"}]},
        "dispersed": {label: "Dispersed"},
        // Core p.85 prints the animal trait bare; the range is a species printing, Aliens 3 p.114.
        "echolocation": {label: "Echolocation", params: [{slot: "range", type: "distance", optional: true}]},
        "energy": {label: "Energy"},
        "explosive": {label: "Explosive", params: [{slot: "damage", type: "dice"}, {slot: "radius", type: "distance"}]},
        "fast-metabolism": {label: "Fast Metabolism", params: [{slot: "dm", type: "positive"}], conflict: ["slow-metabolism"]},
        "floater": {label: "Floater"},
        "flyer": {label: "Flyer", params: [{slot: "band", type: "band"}]},
        "gigantic": {label: "Gigantic"},
        "gossamer": {label: "Gossamer"},
        "heightened-senses": {label: "Heightened Senses"},
        "ir-uv-vision": {label: "IR/UV Vision"},
        "large": {label: "Large", params: [{slot: "dm", type: "positive"}], conflict: ["small"]},
        "mesmerise": {label: "Mesmerise", params: [{slot: "difficulty", type: "difficulty"}]},
        "ornery": {label: "Ornery"},
        "particulate": {label: "Particulate"},
        "poison": {label: "Poison", params: [{slot: "difficulty", type: "difficulty"}, {slot: "damage", type: "dice", optional: true}, {slot: "effect", type: "text", optional: true}, {slot: "interval", type: "interval"}]},
        "psionic": {label: "Psionic", params: [{slot: "score", type: "int"}]},
        "rage": {label: "Rage"},
        "slow-metabolism": {label: "Slow Metabolism", params: [{slot: "dm", type: "negative"}], conflict: ["fast-metabolism"]},
        "small": {label: "Small", params: [{slot: "dm", type: "negative"}], conflict: ["large"]},
        "strange": {label: "Strange"},
        "tough": {label: "Tough"},
        "toxic": {label: "Toxic", params: [{slot: "range", type: "distance"}, {slot: "damage", type: "dice"}]},
        "vacuum": {label: "Vacuum"},
    },
    biotech: {
        "ectothermic": {label: "Ectothermic", conflict: ["endothermic"]},
        "endothermic": {label: "Endothermic", conflict: ["ectothermic"]},
        // The book prints the effect on the STRUCTURE line -- "3 (heals every 6 hours)" -- and
        // never the trait beside a number, so the parameter is the interval it buys. Base rate is
        // once a day and each of the three applications shortens it. VH2026 p.132.
        "fast-regenerator": {label: "Fast Regenerator",
            params: [{slot: "interval", type: "level"}],
            levels: ["12 hours", "6 hours", "3 hours"]},
        "invertebrate": {label: "Invertebrate", conflict: ["vertebrate"]},
        "vertebrate": {label: "Vertebrate", conflict: ["invertebrate"]},
    },
    robot: {
        "acv": {label: "ACV"},
        "alarm": {label: "Alarm"},
        "amphibious": {label: "Amphibious"},
        "armour": {label: "Armour", params: [{slot: "score", type: "positive"}, {slot: "conditionalScore", type: "positive", optional: true}, {slot: "condition", type: "text", optional: true}]},
        "atv": {label: "ATV", params: [{slot: "band", type: "band", optional: true}]},
        "flyer": {label: "Flyer", params: [{slot: "band", type: "band", default: "idle"}]},
        "hardened": {label: "Hardened"},
        "heightened-senses": {label: "Heightened Senses"},
        "invisible": {label: "Invisible"},
        "ir-uv-vision": {label: "IR/UV Vision"},
        "ir-vision": {label: "IR Vision"},
        "large": {label: "Large", params: [{slot: "dm", type: "positive"}], conflict: ["small"], derived: "size"},
        "seafarer": {label: "Seafarer", params: [{slot: "band", type: "band", optional: true}]},
        "small": {label: "Small", params: [{slot: "dm", type: "negative"}], conflict: ["large"], derived: "size"},
        "stealth": {label: "Stealth", params: [{slot: "score", type: "positive"}]},
        "thruster": {label: "Thruster", params: [{slot: "acceleration", type: "decimal", default: "0.1"}]},
    },
    shipWeapon: {
        "ap": {label: "AP", params: [{slot: "score", type: "int"}]},
        "auto": {label: "Auto", params: [{slot: "score", type: "int"}]},
        "chain-reaction": {label: "Chain Reaction"},
        "high-yield": {label: "High Yield", conflict: ["very-high-yield"]},
        "intense-focus": {label: "Intense Focus"},
        "ion": {label: "Ion"},
        "orbital-bombardment": {label: "Orbital Bombardment"},
        "orbital-strike": {label: "Orbital Strike"},
        "radiation": {label: "Radiation"},
        "reductor": {label: "Reductor"},
        "smart": {label: "Smart"},
        "very-high-yield": {label: "Very High Yield", conflict: ["high-yield"]},
        "weak": {label: "Weak"},
    },
    species: {
        "arm-antlers": {label: "Arm-Antlers"},
        "armour": {label: "Armour", params: [{slot: "score", type: "positive"}]},
        "big-and-tough": {label: "Big and Tough"},
        "bite": {label: "Bite"},
        "brachiator": {label: "Brachiator"},
        "burrowing": {label: "Burrowing"},
        "chameleon": {label: "Chameleon"},
        "claustrophobic": {label: "Claustrophobic"},
        "claws": {label: "Claws"},
        "close-combat-aversion": {label: "Close Combat Aversion"},
        "cold-resistance": {label: "Cold Resistance"},
        "coward": {label: "Coward"},
        "deep-diver": {label: "Deep Diver", params: [{slot: "depth", type: "distance"}]},
        "dewclaw": {label: "Dewclaw"},
        "droyne-claws": {label: "Droyne Claws"},
        "echolocation": {label: "Echolocation", params: [{slot: "range", type: "distance"}]},
        "enhanced-senses": {label: "Enhanced Senses"},
        "extra-limbs": {label: "Extra Limbs"},
        "fast-metabolism": {label: "Fast Metabolism", params: [{slot: "dm", type: "positive"}]},
        "gregarious": {label: "Gregarious"},
        "heightened-senses": {label: "Heightened Senses"},
        "hiver-physiology": {label: "Hiver Physiology"},
        "hyper-acclimatisation": {label: "Hyper-acclimatisation"},
        "large": {label: "Large", params: [{slot: "dm", type: "positive"}]},
        "manual-dexterity": {label: "Manual Dexterity"},
        "natural-weapons": {label: "Natural Weapons"},
        "ozone-immunity": {label: "Ozone Immunity"},
        "physical-coward": {label: "Physical Coward"},
        "poor-senses": {label: "Poor Senses"},
        "radiation-resistance": {label: "Radiation Resistance"},
        "regeneration": {label: "Regeneration"},
        "sense-of-smell-no-sense-of-smell": {label: "Sense of Smell/No Sense of Smell"},
        "social-norms": {label: "Social Norms"},
        "speed-of-hoof": {label: "Speed of Hoof"},
        "stability": {label: "Stability"},
        "structured-mind": {label: "Structured Mind"},
        "succour-syndrome": {label: "Succour Syndrome"},
        "swimmer": {label: "Swimmer", params: [{slot: "speed", type: "distance"}]},
        "temperature-resistance": {label: "Temperature Resistance"},
        "wings": {label: "Wings"},
    },
    vehicle: {
        "afv": {label: "AFV"},
        "atv": {label: "ATV"},
        "off-roader": {label: "Off-Roader"},
        "open-topped": {label: "Open-Topped"},
        "open-vehicle": {label: "Open Vehicle"},
        "responsive": {label: "Responsive", conflict: ["unresponsive"]},
        "tracked": {label: "Tracked"},
        "unresponsive": {label: "Unresponsive", conflict: ["responsive"]},
        "vtol": {label: "VTOL"},
    },
    weapon: {
        "accurate": {label: "Accurate"},
        "ap": {label: "AP", params: [{slot: "score", type: "int"}], conflict: ["lo-pen"]},
        "artillery": {label: "Artillery"},
        "auto": {label: "Auto", params: [{slot: "score", type: "int"}]},
        "blast": {label: "Blast", params: [{slot: "radius", type: "distance"}]},
        "bulky": {label: "Bulky", conflict: ["very-bulky"]},
        "burn": {label: "Burn", params: [{slot: "rounds", type: "count", optional: true}]},
        "corrosion-resistant": {label: "Corrosion-Resistant", params: [{slot: "score", type: "positive"}]},
        "corrosive": {label: "Corrosive"},
        "dangerous": {label: "Dangerous", conflict: ["very-dangerous"]},
        "destructive": {label: "Destructive"},
        "emissions-signature": {label: "Emissions Signature", params: [{slot: "level", type: "level"}], levels: ["minimal", "small", "low", "normal", "high", "very high", "extreme"]},
        "fire": {label: "Fire"},
        "hazardous": {label: "Hazardous", params: [{slot: "score", type: "negative"}]},
        "inaccurate": {label: "Inaccurate", params: [{slot: "score", type: "negative", optional: true}]},
        "incendiary": {label: "Incendiary", params: [{slot: "score", type: "int", optional: true}]},
        "ion": {label: "Ion"},
        "lo-pen": {label: "Lo-Pen", params: [{slot: "multiplier", type: "int"}], conflict: ["ap"]},
        "one-use": {label: "One Use"},
        "physical-signature": {label: "Physical Signature", params: [{slot: "level", type: "level"}], levels: ["minimal", "small", "low", "normal", "high", "very high", "extreme"]},
        "radiation": {label: "Radiation"},
        "ramshackle": {label: "Ramshackle", params: [{slot: "score", type: "negative"}]},
        "scope": {label: "Scope"},
        "silent": {label: "Silent"},
        "slow-loader": {label: "Slow Loader", params: [{slot: "actions", type: "int"}]},
        "smart": {label: "Smart"},
        "smasher": {label: "Smasher"},
        "sonic": {label: "Sonic", params: [{slot: "score", type: "negative"}]},
        "spread": {label: "Spread", params: [{slot: "score", type: "int"}]},
        "stun": {label: "Stun"},
        "unreliable": {label: "Unreliable", params: [{slot: "threshold", type: "int"}]},
        "very-bulky": {label: "Very Bulky", conflict: ["bulky"]},
        "very-dangerous": {label: "Very Dangerous", conflict: ["dangerous"]},
        "zero-g": {label: "Zero-G"},
    }
};
// <<< generated

/**
 * Which vocabulary a stored trait speaks — part of its identity, not decoration: Radiation is `2D ×
 * 20` rads at personal scale (Core p.79) and a Hull-proportional DM at ship scale (HG p.31), and
 * Armour takes three slots on a creature and one on a species.
 */
export const TRAIT_FAMILIES = Object.freeze({
    animal: "MGT2.TraitFamily.animal",
    biotech: "MGT2.TraitFamily.biotech",
    robot: "MGT2.TraitFamily.robot",
    shipWeapon: "MGT2.TraitFamily.shipWeapon",
    species: "MGT2.TraitFamily.species",
    vehicle: "MGT2.TraitFamily.vehicle",
    weapon: "MGT2.TraitFamily.weapon",
    custom: "MGT2.TraitFamily.custom"
});

/** The key a trait that matched nothing is stored under. */
export const CUSTOM_KEY = "custom";

// The six of the twelve parameter types that yield a number a rule can read; the other six —
// `dice`, `interval`, `band`, `difficulty`, `level`, `text` — never do, so their `num` stays null.
const NUMERIC_TYPES = new Set(["int", "positive", "negative", "distance", "decimal", "count"]);

const DICE = /^[+-]?\d*[dD]\d*\s*(?:[+-]\s*\d+)?$/;
const INTERVAL = /^\d*[dD]\d*\s*(?:[+-]\s*\d+)?\s+\S+/;
const LEADING_NUMBER = /^([+-]?\d+(?:[.,]\d+)?)\s*(.*)$/;

/** What the books print where a rating has no limit: a meson gun's AP, HG p.32. It has no number. */
const UNLIMITED = "∞";

/** All a number may carry: a unit, or a slash and a figure — `0m`, `Blast 8/25` (FC p.165). */
const UNIT = /^(?:[a-z]?|\/\S+)$/i;

/** Typographic stand-ins for `-`: true minus, en dash, hyphen, non-breaking hyphen. */
const SIGNS = /[−–‐‑]/g;

/** Folded for matching only: signs regularised, case dropped, length untouched. */
function fold(text) {
    return String(text ?? "").replace(SIGNS, "-").toLowerCase();
}

/** A name folded further, a hyphen reading as a space: the books print `One-Use` for One Use. */
function foldName(text) {
    return fold(text).replace(/-/g, " ");
}

function deepFreeze(value) {
    if ((value === null) || (typeof value !== "object") || Object.isFrozen(value)) return value;
    Object.freeze(value);
    for (const inner of Object.values(value)) deepFreeze(inner);
    return value;
}

// Each entry gains its own identity so a lookup result stands alone.
for (const [family, entries] of Object.entries(REGISTRY)) {
    for (const [slug, entry] of Object.entries(entries)) {
        Object.assign(entry, { slug, family, params: entry.params ?? [] });
    }
}

/**
 * The registry, indexed for the two lookups that happen: `TRAITS[family][slug]` resolves a stored
 * trait's behaviour, `TRAITS[family]` is the family's whole vocabulary.
 */
export const TRAITS = deepFreeze(REGISTRY);

/**
 * Spellings the books print for a trait the registry names otherwise, canonical slug to alternates.
 */
const ALIASES = Object.freeze({
    blast: ["Burst"],
    camouflaged: ["Camouflage"],
    armour: ["Armoured", "Armor", "Armored"],
    // `One Shot` on the thrown weapons (Dart, Javelin — CSC p.154) is `One Use` said differently:
    // the weapon is expended after a single use.
    "one-use": ["One Shot"]
});

/** The same entries as arrays, ordered by label — what the autocomplete lists. */
const FAMILY_LIST = Object.freeze(Object.fromEntries(Object.entries(TRAITS).map(([family, entries]) =>
    [family, Object.freeze(Object.values(entries).sort((a, b) => a.label.localeCompare(b.label)))])));

/**
 * Every spelling a family answers to, paired with the entry it names and longest first so that
 * `Very Bulky` is tried before `Bulky`.
 */
const FAMILY_LABELS = Object.freeze(Object.fromEntries(Object.entries(TRAITS).map(([family, entries]) => {
    const spellings = [];
    for (const entry of Object.values(entries)) {
        spellings.push({ label: entry.label, entry });
        for (const alias of ALIASES[entry.slug] ?? []) spellings.push({ label: alias, entry });
    }
    return [family, Object.freeze(spellings.sort((a, b) => b.label.length - a.label.length))];
})));

/**
 * A family's spellings with the active language's own names after the registry's: the autocomplete
 * offers `Petit`, and a name it offers must read back. Built per call: it runs on a typed trait only.
 */
function familyLabels(family) {
    const base = FAMILY_LABELS[family] ?? [];
    const i18n = globalThis.game?.i18n;
    if (!i18n?.lang) return base;
    const spellings = [...base];
    for (const entry of Object.values(TRAITS[family] ?? {})) {
        const key = `MGT2.Traits.${entry.slug}`;
        if (i18n.has(key)) spellings.push({ label: i18n.localize(key), entry });
    }
    // Stable: on a tie the registry's own spelling is tried first.
    return spellings.sort((a, b) => b.label.length - a.label.length);
}

/** One entry by its stored identity, or null. */
export function getTrait(family, key) {
    return TRAITS[family]?.[key] ?? null;
}

/** A family's whole vocabulary, ordered by label. Empty for `custom`, which has none. */
export function familyTraits(family) {
    return FAMILY_LIST[family] ?? [];
}

/**
 * A stored trait's first numeric parameter, signed by the slot type the registry declared: a world
 * that typed `Inaccurate (1)` meant the penalty, and the type is the only thing that knows.
 */
export function traitNumber(entry) {
    const slots = getTrait(entry?.family, entry?.key)?.params ?? [];
    for (const [index, param] of (entry?.params ?? []).entries()) {
        if ((param.num === null) || (param.num === undefined)) continue;
        const type = slots.find(s => s.slot === param.slot)?.type ?? slots[index]?.type;
        if (type === "negative") return -Math.abs(param.num);
        if (type === "positive") return Math.abs(param.num);
        return param.num;
    }
    return 0;
}

/** Folded words, a plural's `s` dropped: `vs. Lasers` reads `vs`, `laser`. */
function conditionWords(text) {
    return (fold(text).match(/\p{L}+/gu) ?? []).map(word => word.replace(/s$/, ""));
}

/** `{score, types}`: a trait's second score and the `MGT2.DamageTypes` its condition names, or null. */
export function traitConditional(entry) {
    const params = entry?.params ?? [];
    const score = params.find(p => p.slot === "conditionalScore")?.num;
    if (!Number.isFinite(score)) return null;
    const words = new Set(conditionWords(params.find(p => p.slot === "condition")?.value));
    const types = Object.entries(CONFIG.MGT2?.DamageTypes ?? {}).filter(([key, label]) =>
        [key, game.i18n.localize(label)].some(name => {
            const named = conditionWords(name);
            return (named.length > 0) && named.every(word => words.has(word));
        })).map(([key]) => key);
    return types.length ? { score: Math.abs(score), types } : null;
}

/** How each weapon trait meets an attack roll — Core p.79, CSC p.131 and FC p.6-8 between them. */
export const WEAPON_ROLL = Object.freeze({
    // Core p.79: "a negative DM equal to the difference between their STR DM and +1"; +2 for Very Bulky.
    "bulky": { tone: "applied", strength: 1 },
    "very-bulky": { tone: "applied", strength: 2 },
    // FC p.7: "The DM is applied to attack rolls and the results of weapon malfunctions."
    "ramshackle": { tone: "applied", param: true },
    // FC p.7 past 10 m when scored; VH2026 p.17 prints it bare and takes the Core's bands in metres.
    "inaccurate": { tone: "offered", param: true, when: "beyond", value: 10,
        tiers: [[50, 0], [250, -4], [500, -8], [null, -12]] },
    "accurate": { tone: "offered", bands: { short: 2, normal: 2, long: 1, extreme: 1 } },   // VH2026 p.16
    // FC p.8: "the firer MAY add the Spread value", and only "within its base range".
    "spread": { tone: "offered", param: true, when: "within" },
    // Core p.79: the 100 m rule is ignored "so long as the Traveller aims before shooting".
    "scope": { tone: "offered", requires: "aiming", suppress: "rangeThreshold", checked: true },
    // Core folio 79: Auto has three fire modes, and each of the three rules the trait carries hangs
    // off which one was picked — so its control is the prompt's own fire-mode strip rather than a
    // chip, and the chip states the score the strip reads.
    "auto": { tone: "applied", control: "fireMode" },
    // CSC p.131: DM-2, but only for indirect fire at a target that cannot be physically seen.
    "artillery": { tone: "offered", dm: -2 },
    "ap": { tone: "reminded", target: true },
    "lo-pen": { tone: "reminded", target: true },
    // Core folio 79: "the target will receive 2D x 20 rads" — a dose delivered to whoever was hit,
    // so it is resolved on the apply path like AP and Lo-Pen.
    "radiation": { tone: "reminded", target: true },
    // RH folio 106: an ion hit shuts a robot's brain down and its armour does not protect.
    "ion": { tone: "reminded", target: true },
    "smart": { tone: "reminded", target: true },
    "blast": { tone: "reminded", target: true },
    // Aliens 3 folio 180: whoever is hit makes an END check at the Sonic score; HG folio 72: Intense Focus is AP+2.
    "sonic": { tone: "reminded", target: true },
    "intense-focus": { tone: "reminded", target: true }
});

// Companion p.93-94: five creature traits substitute into the damage expression rather than scaling
// its total, and each names the damage types that get through untouched.
export const DAMAGE_RESPONSE = Object.freeze({
    "dispersed": { transform: "reduced", exceptions: ["blades", "fire"] },
    "tough": { transform: "reduced", exceptions: [] },
    "gossamer": { transform: "minimum", exceptions: [] },
    "particulate": { transform: "minimum", exceptions: ["fire"] },
    "energy": { transform: "immune", exceptions: [] }
});

/** Weakest first: the order two traits on one creature are resolved in. */
const TRANSFORMS = ["full", "reduced", "minimum", "immune"];

/**
 * Which transform a defender's traits select, and what bypasses it.
 * @param {(key: string) => boolean} has   Whether the defender carries a trait
 */
export function resolveDamageResponse(has) {
    let transform = "full";
    let exceptions = null;
    for (const [key, response] of Object.entries(DAMAGE_RESPONSE)) {
        if (!has(key)) continue;
        if (TRANSFORMS.indexOf(response.transform) > TRANSFORMS.indexOf(transform)) {
            transform = response.transform;
        }
        exceptions = (exceptions === null) ? [...response.exceptions]
            : exceptions.filter(type => response.exceptions.includes(type));
    }
    return { transform, exceptions: exceptions ?? [] };
}

/**
 * The two traits that leave something behind on whoever was hit, and the `disease` sub-type each
 * one becomes.
 */
export const HAZARD_TRAITS = Object.freeze({ poison: "poison", diseased: "disease" });

/** Letters only, accents dropped: `Très Difficile (12+)` → `tresdifficile`. */
const difficultyLetters = text => String(text ?? "").normalize("NFD").replace(/\p{M}/gu, "")
    .toLowerCase().replace(/\(.*/, "").replace(/[^a-z]/g, "");

/**
 * `very slow` → `VerySlow`, the client's own name too (`Lent`): the Speed Band a Flyer slot names.
 * @returns {string|null}   Null for anything the ladder does not name
 */
export function speedBandKey(value) {
    const folded = difficultyLetters(value);
    if (folded === "") return null;
    const bands = CONFIG.MGT2?.SpeedBands ?? {};
    return Object.keys(bands).find(key => difficultyLetters(key) === folded)
        ?? Object.keys(bands).find(key => difficultyLetters(game.i18n?.localize(bands[key])) === folded)
        ?? null;
}

/**
 * `Very Difficult (12+)` → `VeryDifficult`; the client's own name too (`Difficile`), and a bare
 * target (`10+`). A French poison typed `Difficile` reached its victim at Average.
 * @returns {string|null}   Null for anything the ladder does not name
 */
export function difficultyKey(value) {
    const targets = CONFIG.MGT2?.DifficultyTargets ?? {};
    const keys = Object.keys(targets);
    const folded = difficultyLetters(value);
    if (folded === "") {
        const target = /^\s*\(?\s*(\d+)\s*\+\s*\)?\s*$/.exec(String(value ?? ""))?.[1];
        return keys.find(key => targets[key] === Number(target)) ?? null;
    }
    return keys.find(key => difficultyLetters(key) === folded)
        ?? keys.find(key => difficultyLetters(game.i18n?.localize(`MGT2.DifficultyName.${key}`)) === folded)
        ?? null;
}

/**
 * The `disease` Item a Poison or Diseased trait inflicts, as creation data.
 * @param {object} entry          A stored trait
 * @param {string} [sourceName]   What carried it — the weapon, or the creature that bit
 * @returns {object|null}         Null for any trait that is not a hazard
 */
export function buildHazardItem(entry, sourceName) {
    const subType = HAZARD_TRAITS[entry?.key];
    if (!subType) return null;

    const slots = {};
    for (const param of entry.params ?? []) {
        if (param.slot && (param.value !== "")) slots[param.slot] = param.value;
    }
    const difficulty = difficultyKey(slots.difficulty);
    const label = traitLabel(entry);

    return {
        type: "disease",
        name: sourceName
            ? game.i18n.format("MGT2.Hazard.Name", { trait: label, source: sourceName })
            : label,
        system: {
            subType,
            // A name the ladder does not carry is left to the field's own default rather than
            // guessed: the disease sheet states its check on a select with no empty option.
            ...(difficulty ? { difficulty } : {}),
            damage: slots.damage ?? "",
            effect: slots.effect ?? "",
            interval: slots.interval ?? "",
            description: entry.note ?? ""
        }
    };
}

/** Every hazard a trait list carries, in stored order — Tezheerekti carries both. */
export function hazardTraits(entries) {
    return Object.values(entries ?? []).filter(entry => Boolean(HAZARD_TRAITS[entry?.key]));
}

/**
 * The one field that replaces six identical `{name, description}` arrays.
 * @param {string} family   The vocabulary this site speaks, and the family a new entry starts in
 */
export function createTraitsField(family) {
    return new fields.ArrayField(new fields.SchemaField({
        family: new fields.StringField({ required: true, blank: false, initial: family, choices: TRAIT_FAMILIES }),
        key: new fields.StringField({ required: true, blank: false, initial: CUSTOM_KEY }),
        params: new fields.ArrayField(new fields.SchemaField({
            slot: new fields.StringField({ required: false, blank: true, initial: "" }),
            value: new fields.StringField({ required: true, blank: true }),
            num: new fields.NumberField({ required: false, nullable: true, initial: null })
        })),
        note: new fields.StringField({ required: false, blank: true, trim: true, initial: "" })
    }));
}

/** The derived lookup `prepareDerivedData` hangs on a document: slug to stored entry. */
export function buildTraitMap(entries) {
    const map = {};
    for (const entry of entries ?? []) {
        // The first wins, as in `MGT2Helper.traitScore`: a list saved with one trait twice must not
        // read its Armour from one entry and its conditional score from the other.
        if (entry?.key && (entry.key !== CUSTOM_KEY) && !(entry.key in map)) map[entry.key] = entry;
    }
    return map;
}

/**
 * The localised name of a stored trait — its `note` for a custom one, which is the owner's own
 * text.
 */
export function traitLabel(entry) {
    if (!entry) return "";
    if (entry.key === CUSTOM_KEY) return entry.note ?? "";
    const key = `MGT2.Traits.${entry.key}`;
    if (game.i18n.has(key)) return game.i18n.localize(key);
    return getTrait(entry.family, entry.key)?.label ?? entry.key;
}

/** What a slot holds. Named because the order is per trait and nothing else states it. */
export function slotLabel(slot) {
    const key = `MGT2.TraitSlot.${slot}`;
    return game.i18n.has(key) ? game.i18n.localize(key) : (slot ?? "");
}

function levelSlug(text) {
    return foldName(text).trim().replace(/\s+/g, "-");
}

/** A slot's value as a gloss prints it: a registry level in words, signed where its type is, else the number. */
function glossValue(type, param, levels = []) {
    const value = String(param.value ?? "").trim();
    const key = `MGT2.TraitLevel.${levelSlug(value)}`;
    if ((type === "level") && levels.some(l => levelSlug(l) === levelSlug(value)) && game.i18n.has(key)) {
        return game.i18n.localize(key);
    }
    // The stored name is the book's English: a French gloss read `test d'END Difficult`.
    const difficulty = (type === "difficulty") ? difficultyKey(value) : null;
    if (difficulty) {
        return `${game.i18n.localize(`MGT2.DifficultyName.${difficulty}`)} (${CONFIG.MGT2.DifficultyTargets[difficulty]}+)`;
    }
    const band = (type === "band") ? speedBandKey(value) : null;
    if (band) return game.i18n.localize(CONFIG.MGT2.SpeedBands[band]);
    const num = param.num;
    if (!NUMERIC_TYPES.has(type) || !Number.isFinite(num)) return value;
    const text = Math.abs(num).toLocaleString(game.i18n.lang);
    if (type === "positive") return `+${text}`;
    if (type === "negative") return `-${text}`;
    return num < 0 ? `-${text}` : text;
}

/** A stored trait's one-line rule gloss with its slots filled in; "" for a custom trait. */
export function traitGloss(entry) {
    if (!entry?.key || (entry.key === CUSTOM_KEY)) return "";
    const key = `MGT2.TraitGloss.${entry.family}.${entry.key}`;
    const rule = game.i18n.pluralRules.select(Math.abs(traitNumber(entry)));
    const id = [key, `${key}.${rule}`, `${key}.other`].find(id => game.i18n.has(id));
    if (!id) return "";
    const trait = getTrait(entry.family, entry.key);
    const slots = trait?.params ?? [];
    const data = {};
    for (const [index, param] of (entry.params ?? []).entries()) {
        const slot = slots.find(s => s.slot === param.slot) ?? slots[index];
        if (slot && (String(param.value ?? "").trim() !== "")) data[slot.slot] = glossValue(slot.type, param, trait.levels);
    }
    // A slot left blank prints as the books' own X: `AP (X)`.
    return game.i18n.localize(id).replace(/\{(\w+)\}/g, (token, name) => data[name] ?? "X");
}

/** `Armour (+7, +10, vs. lasers)` — the chip's own text, for a tooltip or a one-line summary. */
export function formatTrait(entry) {
    const label = traitLabel(entry);
    const params = (entry?.params ?? []).map(p => p.value).filter(v => v !== "");
    return params.length > 0 ? `${label} (${params.join(", ")})` : label;
}

/** Split on any of `separators` at depth zero: `Diseased (Average (8+), D3, 1D days)` nests. */
function splitTokens(text, separators = ",") {
    const tokens = [];
    let depth = 0;
    let start = 0;
    for (let i = 0; i < text.length; i++) {
        const c = text[i];
        if (c === "(") depth++;
        else if (c === ")") depth--;
        else if (separators.includes(c) && (depth === 0)) {
            tokens.push(text.slice(start, i).trim());
            start = i + 1;
        }
    }
    tokens.push(text.slice(start).trim());
    return tokens.filter(t => t !== "");
}

/**
 * Whether a printed token can be what a slot of this type wants.
 * @param {boolean} [splits]   A `text` slot follows, so a trailing phrase is cut into it
 */
function fitsType(type, token, splits = false) {
    const folded = fold(token);
    switch (type) {
        case "dice": return DICE.test(folded);
        case "interval": return INTERVAL.test(folded);
        case "int": case "positive": case "negative": case "distance": case "decimal":
            return numeric(folded, token, splits);
        // "an integer count, which may itself be printed as dice" — Composite (1D+3D).
        case "count": return numeric(folded, token, splits) || DICE.test(folded);
        default: return true;
    }
}

/** A number and its unit. A phrase after it is a cell that lost its separator, not a value. */
function numeric(folded, token, splits) {
    if (token.trim() === UNLIMITED) return true;
    const match = LEADING_NUMBER.exec(folded);
    return Boolean(match) && (splits || UNIT.test(match[2]));
}

function slotNumber(type, token) {
    const folded = fold(token);
    if (!NUMERIC_TYPES.has(type) || DICE.test(folded)) return null;
    const match = LEADING_NUMBER.exec(folded);
    if (!match) return null;
    const value = Number(match[1].replace(",", "."));
    return Number.isFinite(value) ? value : null;
}

/**
 * Fill an entry's slots from the printed tokens, left to right.
 * @returns {object[]|null}   Null when a required slot could not be filled
 */
function fillSlots(slots, tokens) {
    const params = [];
    const queue = [...tokens];
    for (const [index, slot] of slots.entries()) {
        const remainingRequired = slots.slice(index + 1).filter(s => !s.optional).length;
        const next = slots[index + 1];
        const splits = NUMERIC_TYPES.has(slot.type) && (next?.type === "text");
        let token = queue[0];
        if (token === undefined || (slot.optional
            && ((queue.length <= remainingRequired) || !fitsType(slot.type, token, splits)))) {
            if (slot.optional) continue;
            return null;
        }
        if (!fitsType(slot.type, token, splits)) return null;
        queue.shift();

        if (splits) {
            // Matched on the folded token and cut out of the printed one: folding preserves
            // offsets, so `−10 vs. lasers` keeps its typographic minus in `value`.
            const match = LEADING_NUMBER.exec(fold(token));
            if (match?.[2]) {
                queue.unshift(token.slice(token.length - match[2].length));
                token = token.slice(0, match[1].length);
            }
        }
        params.push({ slot: slot.slot, value: token, num: slotNumber(slot.type, token) });
    }
    return queue.length === 0 ? params : null;
}

/** The printed slots, on commas then the trait's own separator — `/` by default (Core p.85). */
function fillPrinted(entry, text) {
    const own = entry.separator ?? "/";
    return fillSlots(entry.params, splitTokens(text))
        ?? (text.includes(own) ? fillSlots(entry.params, splitTokens(text, `,${own}`)) : null);
}

/**
 * Read a printed trait — `Armour (+12)`, `AP 5`, `Zero-G` — into the stored shape.
 * @returns {{family: string, key: string, params: object[]}|null}   Null when nothing matched
 */
export function parseTraitText(text, family) {
    const printed = String(text ?? "").trim();
    if (printed === "") return null;

    const open = printed.indexOf("(");
    const close = printed.lastIndexOf(")");
    const bracketed = (open > 0) && (close > open);
    // `Poison (Difficult, 1D, 1D hours), Camouflaged` is two traits, not a Poison with a tail.
    if (bracketed && (printed.slice(close + 1).trim() !== "")) return null;
    const name = (bracketed ? printed.slice(0, open) : printed).trim();
    const folded = foldName(name);
    const inner = bracketed ? printed.slice(open + 1, close) : "";

    for (const { label, entry } of familyLabels(family)) {
        const spelling = foldName(label);
        if (folded === spelling) {
            const params = fillPrinted(entry, inner);
            if (params) return { family, key: entry.slug, params };
        }
        // `AP 5`, `Armour +12`, and `AP3` — which the books print 27 times with no separator at
        // all.
        else if (!bracketed && (folded.length > spelling.length) && folded.startsWith(spelling)
            && /[^a-z]/.test(folded.charAt(spelling.length))) {
            const params = fillPrinted(entry, name.slice(label.length).trim());
            if (params) return { family, key: entry.slug, params };
        }
    }
    return null;
}

/** Convert one legacy `{name, description}` entry in place, or leave it alone. */
function migrateTraitEntry(entry, family) {
    if (!entry || (typeof entry !== "object")) return;
    if (entry.key !== undefined) return;
    if (typeof entry.name !== "string") return;

    const parsed = parseTraitText(entry.name, family);
    Object.assign(entry, parsed ?? { family, key: CUSTOM_KEY, params: [] });
    // A world that typed its traits by the book keeps their meaning; one that did not keeps its
    // text.
    const description = (typeof entry.description === "string") ? entry.description.trim() : "";
    entry.note = parsed
        ? description
        : [entry.name.trim(), description].filter(t => t !== "").join(" — ");
}

const RENAMED_SLOTS = Object.freeze({ "weapon.slow-loader": Object.freeze({ rounds: "actions", "": "actions" }) });

function renameSlots(entry) {
    const renamed = RENAMED_SLOTS[`${entry?.family}.${entry?.key}`];
    if (!renamed) return;
    for (const param of Object.values(entry.params ?? {})) {
        const slot = param?.slot ?? "";
        if (param && Object.hasOwn(renamed, slot)) param.slot = renamed[slot];
    }
}

/** The same over a whole array, old slot names renamed (FC p.8: Slow Loader counts minor actions); safe twice. */
export function migrateTraitArray(entries, family) {
    if (!Array.isArray(entries)) return;
    for (const entry of entries) {
        migrateTraitEntry(entry, family);
        renameSlots(entry);
    }
}

/**
 * Re-derive every `num` from the `value` beside it.
 * @param {object|object[]} entries   The submitted list, still indexed by position
 */
export function refreshTraitNumbers(entries) {
    for (const entry of Object.values(entries ?? {})) {
        const slots = getTrait(entry?.family, entry?.key)?.params ?? [];
        for (const [index, param] of Object.values(entry?.params ?? {}).entries()) {
            const type = slots.find(s => s.slot === param.slot)?.type ?? slots[index]?.type;
            param.num = type ? slotNumber(type, String(param.value ?? "").trim()) : null;
        }
    }
}

/**
 * A known name with nothing after it, every slot left blank: picking `Small` from the list must give
 * the chip and its inputs, not a free-text trait that feeds nothing.
 */
function namedTrait(printed, family) {
    const folded = foldName(printed.replace(/\(\s*\)$/, "").trim());
    const entry = familyLabels(family).find(({ label }) => foldName(label) === folded)?.entry;
    if (!entry) return null;
    return { family, key: entry.slug, params: entry.params.map(p => ({ slot: p.slot, value: "", num: null })) };
}

/** Whether two stored traits cannot stand together: one trait twice, or a pair the registry declares in conflict. */
function clashes(a, b) {
    if ((a.key === CUSTOM_KEY) || (b.key === CUSTOM_KEY)) return false;
    if (a.key === b.key) return true;
    return (getTrait(a.family, a.key)?.conflict ?? []).includes(b.key)
        || (getTrait(b.family, b.key)?.conflict ?? []).includes(a.key);
}

/**
 * Append what the autocomplete input was given. A trait already there, or one it conflicts with, is
 * replaced: every reader takes one Armour, and Small beside Large is a transcription error.
 * @param {object[]} [replaced]   Filled with the entries the new one displaced
 * @returns {object[]|null}   The new list, or null when there was nothing to add
 */
export function appendTraitText(entries, text, family, replaced = []) {
    const printed = String(text ?? "").trim();
    if (printed === "") return null;
    // A statblock's whole Traits line pasted at once: `Armour (+2), Heightened Senses, Small (-2)`.
    // Split as soon as one piece is a trait the whole is not, the rest kept as notes beside it: a
    // free-text note with a comma stays whole, and no text after a trait is dropped.
    const read = piece => parseTraitText(piece, family) ?? namedTrait(piece, family);
    const pieces = splitTokens(printed).filter(piece => piece !== "");
    const split = (pieces.length > 1) && !read(printed) && pieces.some(piece => read(piece));
    const list = split ? pieces : [printed];
    let result = Object.values(entries ?? []).map(entry => ({ ...entry }));
    for (const piece of list) {
        const parsed = read(piece);
        const added = parsed ? { ...parsed, params: parsed.params.map(keyedSlot(parsed)), note: "" }
            : { family, key: CUSTOM_KEY, params: [], note: piece };
        const kept = [];
        for (const entry of result) {
            if (clashes(entry, added)) replaced.push(entry);
            else kept.push(entry);
        }
        result = [...kept, added];
    }
    return result;
}

/** A difficulty or Speed Band slot stored as its ladder's key, so every client reads it in its own language. */
function keyedSlot(entry) {
    const slots = getTrait(entry.family, entry.key)?.params ?? [];
    const readers = { difficulty: difficultyKey, band: speedBandKey };
    return param => {
        const read = readers[slots.find(slot => slot.slot === param.slot)?.type];
        const key = read?.(param.value);
        return key ? { ...param, value: key } : param;
    };
}

/**
 * Every slot the registry declares, the stored ones in place and the optional ones left out blank:
 * `Armour (+3)` typed alone had no input for its conditional score, nor Poison for its Effect.
 */
function everySlot(entry) {
    const own = entry.params ?? [];
    const slots = getTrait(entry.family, entry.key)?.params ?? [];
    if (!slots.length || own.some(p => !slots.some(slot => slot.slot === p.slot))) return own;
    return slots.map(slot => own.find(p => p.slot === slot.slot)
        ?? (slot.optional ? { slot: slot.slot, value: "", num: null } : null)).filter(Boolean);
}

/** Say which traits a new one displaced, so a replacement is never silent. */
export function notifyReplaced(replaced, entries) {
    if (!replaced.length) return;
    const added = entries.at(-1);
    ui.notifications.info(game.i18n.format("MGT2.Items.TraitReplaced",
        { old: replaced.map(formatTrait).join(", "), new: traitLabel(added) }));
}

/** The chip row's autocomplete: one input that commits on Enter or on leaving the field. */
export function bindTraitInput(root, add) {
    for (const input of root.querySelectorAll(".codes .addtag input")) {
        const property = input.closest("[data-property]")?.dataset.property;
        const commit = () => {
            const text = input.value;
            input.value = "";
            if (text.trim() !== "") add(property, text);
        };
        input.addEventListener("change", commit);
        input.addEventListener("keydown", event => {
            if (event.key !== "Enter") return;
            event.preventDefault();
            commit();
        });
    }
}

/**
 * One chip row's whole render context.
 * @param {object[]} entries   The stored list
 * @param {string} property    Its path under `system`, which names the form controls
 * @param {string} family      The vocabulary this site speaks
 * @param {string} label       The i18n key of the block's heading
 * @param {boolean} [glossed]  Whether play mode lists each chip with its rule gloss
 */
export function prepareTraitBlock(entries, property, family, label, glossed = false) {
    const rows = Object.values(entries ?? []);
    return {
        property, family, label,
        glossed: glossed && rows.some(entry => entry?.key && (entry.key !== CUSTOM_KEY)),
        familyLabel: TRAIT_FAMILIES[family],
        // One list per family, shared by every chip row on the sheet that speaks it.
        listId: `mgt2-traits-${family}`,
        vocabulary: familyTraits(family).map(entry => ({
            label: traitLabel({ family, key: entry.slug }),
            // The slot names, in order — the one thing a parameterised trait cannot be typed
            // without, since Explosive and Toxic print the same two concepts the other way round.
            hint: entry.params.length > 0 ? `(${entry.params.map(p => slotLabel(p.slot)).join(", ")})` : ""
        })),
        entries: rows.map(entry => ({
            family: entry.family,
            key: entry.key,
            note: entry.note ?? "",
            custom: entry.key === CUSTOM_KEY,
            label: traitLabel(entry),
            gloss: glossed ? traitGloss(entry) : "",
            params: everySlot(entry).map(p => ({ ...p, slotLabel: slotLabel(p.slot) }))
        }))
    };
}
