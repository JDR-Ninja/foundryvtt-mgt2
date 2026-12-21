import { MGT2 } from "./config.js";
import { hazardTraits, traitLabel, traitNumber, WEAPON_ROLL } from "./traits.js";
import { canonicalSkillWords, resolveSkill, skillWords } from "./skill-identity.js";

// What the block says about a row.
const TRAIT_STATUS = {
    applied: "MGT2.RollPrompt.TraitApplied",
    offered: "MGT2.RollPrompt.TraitOffered",
    reminded: "MGT2.RollPrompt.TraitReminded"
};

// HG folio 72: a High Yield die never reads under 2 nor a Very High Yield one under 3; Intense Focus is AP+2.
const YIELD_FLOORS = Object.freeze({ "very-high-yield": 3, "high-yield": 2 });
const INTENSE_FOCUS_AP = 2;


export class MGT2Helper {

    /** A document's rich-text fields, enriched for the toggled editors that display them. */
    // ⚠ A toggled `<prose-mirror>` shows only the HTML inside it while closed — nothing at all when
    // that is empty, whatever its `value` holds, which is read only once the editor opens.
    static async enrichFields(document, keys) {
        const TextEditor = foundry.applications.ux.TextEditor.implementation;
        const out = {};
        for ( const key of keys ) {
            const html = foundry.utils.getProperty(document.system, key);
            if ( typeof html !== "string" ) continue;
            out[key] = await TextEditor.enrichHTML(html, { secrets: document.isOwner,
                rollData: document.getRollData?.() ?? {}, relativeTo: document });
        }
        return out;
    }

    /** Rich text with neither words nor an image in it. */
    static isBlankHtml(html) {
        const text = String(html ?? "");
        return !/<img\b/i.test(text) && !text.replace(/<[^>]*>/g, "").replace(/&nbsp;/g, " ").trim();
    }

    /** Substitute `{0}`, `{1}`… placeholders. The indexed form is persisted in chat message flags. */
    static format(template, ...values) {
        return values.reduce((text, value, i) => text.replaceAll(`{${i}}`, String(value)), template);
    }

    /** A count-dependent string: the key holds one member per CLDR category the language uses. */
    static plural(key, n, data = {}) {
        const has = id => game.i18n.has(id, false);
        const rule = Number.isFinite(n) ? game.i18n.pluralRules.select(n) : "other";
        // The active language first, so one still holding the key as a plain string keeps its text;
        // then `other`, because French selects `many` at a million and defines none.
        const id = [`${key}.${rule}`, key, `${key}.other`].find(has) ?? `${key}.other`;
        const all = { n, ...data };
        // ⚠ Not `format`: it substitutes EVERY placeholder from the data it is handed, so one the
        // caller does not hold prints the word "undefined" at the player. Leave it for whoever does.
        return game.i18n.localize(id).replace(/\{(\w+)\}/g, (token, name) =>
            (name in all) ? all[name] : token);
    }

    static hasValue(object, property) {
        return object != null && Object.hasOwn(object, property)
            && object[property] !== null && object[property] !== undefined && object[property] !== "";
    }

    static compareByName(a, b) {
        if (!Object.hasOwn(a, "name") || !Object.hasOwn(b, "name")) {
            return 0;
        }
        return a.name.toLowerCase().localeCompare(b.name.toLowerCase());
    }

    /** Traveller's pseudo-hex: 0-9, then A for 10 and on through the alphabet, clamped at Z. */
    static uppDigit(value) {
        const n = Math.min(35, Math.max(0, value));
        return n < 10 ? String(n) : String.fromCharCode(55 + n);
    }

    /**
     * ⚠ Display only — `Roll` cannot parse the typographic minus this prints.
     * @param {string} [zero]   What to render for 0 — a readout wants "+0", a label wants "0".
     */
    static signed(value, zero = "0") {
        if (value === 0) return zero;
        return value > 0 ? `+${value}` : `−${-value}`;
    }

    /** An armour's STR and DEX as the CSC prints them ("STR +1 (min. 6) · DEX −1"), or "" when it moves neither. */
    static armourBoostLine(characteristics = {}) {
        return MGT2.ArmourCharacteristics.flatMap(key => {
            const { bonus, minimum } = characteristics[key] ?? {};
            if (!bonus && !Number.isFinite(minimum)) return [];
            const value = `${game.i18n.localize(`MGT2.Characteristics.${key}.short`)} ${MGT2Helper.signed(bonus || 0)}`;
            return [Number.isFinite(minimum)
                ? game.i18n.format("MGT2.Items.ArmourBonusMinimum", { value, minimum }) : value];
        }).join(" · ");
    }

    /** An armour's `conditional` as CSC folio 18 prints it ("6 vs. Laser"), or "" when it has none. */
    static protectionVs({ protection, damageType } = {}) {
        const types = Array.from(damageType ?? [], type => game.i18n.localize(MGT2.DamageTypes[type] ?? type));
        if (!Number.isFinite(protection) || !types.length) return "";
        return game.i18n.format("MGT2.Items.ProtectionVs", { protection, types: types.join(", ") });
    }

    /** A hold as the chat cards draw it; `lot` is the tons this card put aboard, 0 where it took them off. */
    static holdMeter(ship, cargo, lot = 0) {
        const scale = Math.max(cargo.capacity, cargo.used, 1);
        const pct = tons => Math.round(Math.max(0, tons) * 1000 / scale) / 10;
        const over = (cargo.over === true) || (cargo.used > cargo.capacity);
        return { ship: ship.name, used: cargo.used, capacity: cargo.capacity, over,
            aboard: pct(cargo.used - lot), lot: pct(lot), cap: over ? pct(cargo.capacity) : null };
    }

    /** A small portrait for a token: its own art unless that moves, else its actor's. */
    static tokenPortrait(token) {
        const src = token?.texture?.src ?? "";
        return (!src || foundry.helpers.media.VideoHelper.hasVideoExtension(src)) ? (token?.actor?.img ?? "") : src;
    }

    /** A formula as the books print it rather than as the parser reads it. */
    static showFormula(formula) {
        const say = key => game?.i18n?.localize?.(key) ?? key;
        return String(formula ?? "")
            .replace(/3d6dl\b/gi, () => say("MGT2.RollPrompt.BoonDice"))
            .replace(/3d6dh\b/gi, () => say("MGT2.RollPrompt.BaneDice"))
            .replace(/(\d+)d(6|3)\b/gi, (_m, n, faces) => `${n}D${faces === "3" ? "3" : ""}`)
            .replace(/\s*([+\-−])\s*(?=[\d@(])/g, (_m, sign) => (sign === "+") ? " +" : " −")
            .trim();
    }

    static getDisplayDM(dm) {
        return ` (${this.signed(dm)})`;
    }

    /** A credit figure with its thousands grouped. */
    static credits(value) {
        const number = Number(value);
        if (!Number.isFinite(number)) return "";
        return number.toLocaleString(game.i18n?.lang ?? "en");
    }

    static itemCost(item) {
        const system = item?.system ?? {};
        if (!("container" in system) || !("cost" in system)) return 0;
        const qty = system.quantity;
        return (!isNaN(qty) && qty > 0) ? system.cost * qty : 0;
    }

    static getFormulaDM(dm) {
        return (dm === 0) ? "+0" : (dm > 0) ? `+${dm}` : String(dm);
    }

    /**
     * One signed term of a roll formula, optionally naming itself.
     * @param {string} [flavor]   Already localised — it is read by whoever opens the roll
     */
    static term(value, flavor = "") {
        const sign = (value < 0) ? "-" : "+";
        return `${sign} ${Math.abs(value)}${flavor ? `[${flavor}]` : ""}`;
    }

    /** The books' `3D`, Destructive `3DD` (Core p.78) and `3D3`, none of which Foundry's parser reads. */
    static damageFormula(formula) {
        // ⚠ Anchored against letters on both sides, or the `d` of a word is read as a die and prose
        // becomes an expression: "200 rads" once normalised to "200 ra1d6s".
        return String(formula ?? "")
            .replace(/(?<![A-Za-z])(\d*)[dD]{1,2}(3|6)?(?![A-Za-z\d])/g,
                (_m, n, faces) => `${n === "" ? 1 : n}d${faces ?? 6}`);
    }

    /** HG folio 72: every d6 of a normalised damage formula rolled at a floor, `2d6` to `2d6min2`. */
    static yieldFormula(formula, floor) {
        if ( !(floor > 1) ) return formula;
        return String(formula ?? "").replace(/(\d+d6)(?![\da-z])/gi, `$1min${floor}`);
    }

    /** The flat terms an attack adds to its damage dice, in formula order, zeroes dropped. */
    static damageBonuses(damage) {
        return [damage?.effect, damage?.strengthDM, damage?.psiDM, damage?.psiPoints, damage?.burst]
            .filter(term => Number.isFinite(term) && (term !== 0));
    }

    /** Core p.78: the doubled D of `3DD` is the Destructive trait, written into the damage score. */
    static isDestructive(formula) {
        return /\d*[dD]{2}(?!\d)/.test(String(formula ?? ""));
    }

    /** Companion p.93, Reduced Damage: the dice drop to D3 and keep any plus or minus, `3d6-3` to `3D3-3`. */
    static reduceDamageFormula(formula) {
        const reduced = String(formula ?? "").replace(/(\d*)[dD](?:3|6)?(?![0-9dD])/g, (_m, n) => `${n}D3`);
        return Roll.validate(reduced) ? reduced : String(formula ?? "");
    }

    /** Companion p.93, Minimum Damage — one point per die, ignoring any plus or minus. */
    static minimumDamage(formula) {
        let dice = 0;
        for (const [, n] of String(formula ?? "").matchAll(/(\d*)[dD](?:3|6)?(?![0-9dD])/g)) {
            dice += n === "" ? 1 : Number(n);
        }
        return dice;
    }

    /** How many dice a damage score rolls, whichever way it is written. */
    static damageDice(formula) {
        return this.minimumDamage(this.damageFormula(formula));
    }

    /**
     * The score on a parameterised weapon trait — `AP 5`, `Lo-Pen 3` (Core p.79).
     * @param {object[]} traits   Stored traits, or a derived traitMap's values
     * @param {string} key        A registry slug
     */
    static traitScore(traits, key) {
        for (const trait of traits ?? []) {
            if (trait.key === key) return trait.params?.find(p => p.num !== null)?.num ?? 0;
            if (trait.key === "custom") {
                const match = new RegExp(`^\\s*${key}\\b[^0-9+-]*([+-]?\\d+)`, "i").exec(trait.note ?? "");
                if (match) return Number(match[1]);
            }
        }
        return 0;
    }

    /**
     * A free-text Item name against a registry list: lowercased, prefix-insensitive, blank never
     * matching.
     */
    static #namedAs(name, registry) {
        const text = String(name ?? "").trim().toLowerCase();
        return (text !== "") && registry.some(entry => text.startsWith(entry));
    }

    /** Whether a rolled skill is the Medic skill Core p.82 drives first aid off. */
    static isFirstAidSkill(name) {
        return MGT2.FirstAidSkills.some(skill => MGT2Helper.matchesSkill(name, skill));
    }

    /**
     * CSC p.66's exception to the Processing 0 count: Interface "will run in conjunction with one
     * other Bandwidth 0 program".
     */
    static isInterfaceSoftware(name) {
        return MGT2Helper.#namedAs(name, MGT2.InterfaceSoftware);
    }

    /** Core p.172 fires these in salvos; HG p.29 keeps the mount's damage multiple off them. */
    static isMissileWeapon(weapon) {
        if (MGT2Helper.hasTrait(weapon?.system?.traits, "smart")) return true;
        const name = String(weapon?.name ?? "").toLowerCase();
        return MGT2.MissileWeapons.some(word => name.includes(word));
    }

    /**
     * The Weapon traits block: one row per stored trait, each in the tone its own rule earns.
     * @param {Item} weapon        The weapon being attacked with
     * @param {number} strengthDM  The attacker's STR DM, which Bulky and Very Bulky read
     */
    static tieredDM(rule, { distance = 0, range = 0, threshold = 0 } = {}) {
        if ( rule.bands ) {
            const band = this.rangeBand(distance, range, threshold);
            return band ? (rule.bands[band.key] ?? 0) : 0;
        }
        if ( !rule.tiers || !(distance > 0) ) return 0;
        const tier = rule.tiers.find(([ceiling]) => (ceiling === null) || (distance <= ceiling));
        return tier ? tier[1] : 0;
    }

    static weaponTraitRows(weapon, strengthDM = 0, distance = 0, threshold = 0) {
        const range = this.getNumberFromInput((weapon?.system.effective?.range ?? weapon?.system.range)?.value);
        // The traits the loaded round and the fitted accessories leave the weapon with.
        const traits = weapon?.system.effective?.traits ?? weapon?.system.traits;
        return (traits ?? []).map(trait => {
            const rule = WEAPON_ROLL[trait.key] ?? {};
            const tone = rule.tone ?? "reminded";
            const term = traitLabel(trait);
            // Scope and Auto carry no DM of their own: they void another row rather than add to it.
            const numeric = Boolean(rule.param || rule.strength || rule.dm);
            let dm = rule.dm ?? 0;
            if (rule.param) dm = traitNumber(trait);
            // A scored Inaccurate is the Field Catalogue's; a bare one is VH2026's, and Accurate is
            // only ever banded. Both read the distance the prompt has, or nothing before it is typed.
            const scaled = rule.bands || (rule.tiers && !dm);
            if (scaled) dm = this.tieredDM(rule, { distance, range, threshold });
            // Core p.79: the penalty is what the wearer's STR DM falls short by, and nothing when
            // it does not fall short.
            if (rule.strength) dm = Math.min(0, strengthDM - rule.strength);

            return {
                key: trait.key, term, tone, dm, numeric: numeric || Boolean(scaled),
                tiers: (scaled && rule.tiers) ? JSON.stringify(rule.tiers) : "",
                bands: rule.bands ? JSON.stringify(rule.bands) : "",
                auto: Boolean(rule.when || scaled),
                name: `trait-${trait.key}`,
                display: numeric ? this.signed(dm, "+0") : "—",
                params: (trait.params ?? []).map(p => p.value).filter(value => value !== ""),
                checked: rule.checked === true,
                requires: rule.requires ?? "",
                suppress: rule.suppress ?? "",
                when: scaled ? "" : (rule.when ?? ""),
                whenValue: (rule.when === "within") ? range : (rule.value ?? 0),
                status: rule.target ? "MGT2.RollPrompt.TraitNeedsTarget"
                    : (rule.control ? `MGT2.RollPrompt.TraitControl.${rule.control}` : TRAIT_STATUS[tone])
            };
        }).concat(this.#fittedRows(weapon));
    }

    /** CSC folios 175-176: a fitted accessory's DMs, offered by the distance in the weapon's own unit. */
    static #fittedRows(weapon) {
        const unit = weapon?.system.effective?.range?.unit;
        return (weapon?.system.effective?.attackDMs ?? []).map(row => {
            const ranged = (row.within !== null) || (row.beyond !== null);
            return { key: "fitted", term: row.name, tone: "offered", dm: row.dm, numeric: true, tiers: "", bands: "",
                auto: ranged, name: `fitted-${row.id}-${row.index}`, display: this.signed(row.dm, "+0"),
                params: [(row.beyond !== null) && game.i18n.format("MGT2.Items.AttackFrom", { n: row.beyond }),
                    (row.within !== null) && game.i18n.format("MGT2.Items.AttackUnder", { n: row.within })].filter(Boolean),
                checked: !ranged, requires: "", suppress: "", when: ranged ? "range" : "", whenValue: 0,
                under: this.metresIn(row.within, unit) ?? "", from: this.metresIn(row.beyond, unit) ?? "",
                status: TRAIT_STATUS.offered };
        });
    }

    /** A distance printed in metres, in the unit a weapon's range is scored in; null stays null. */
    static metresIn(metres, unit) {
        if ( !Number.isFinite(metres) ) return null;
        return (unit === "kilometer") ? (metres / 1000) : metres;
    }

    /** Whether a stored trait list carries a registry slug at all. */
    static hasTrait(traits, key) {
        const pattern = new RegExp(`^\\s*${key}\\b`, "i");
        return (traits ?? []).some(trait =>
            (trait.key === key) || ((trait.key === "custom") && pattern.test(trait.note ?? "")));
    }

    /** Core folios 74, 77: the Effect a hit adds; a Blast miss rolls with none (folio 131); null rolls nothing. */
    static attackEffect(effect, traits, failed = false) {
        if (!failed && (effect >= 0)) return effect;
        return this.hasTrait(traits, "blast") ? 0 : null;
    }

    /** What a weapon's traits tell the apply path, for every site that posts a damage payload. */
    static damageTraits(traits, { weapon = null, missile = false } = {}) {
        return {
            ap: this.traitScore(traits, "ap") + (this.hasTrait(traits, "intense-focus") ? INTENSE_FOCUS_AP : 0),
            loPen: this.traitScore(traits, "lo-pen"),
            sonic: this.hasTrait(traits, "sonic") ? -Math.abs(this.traitScore(traits, "sonic")) : null,
            yieldFloor: this.yieldFloor(traits, { weapon, missile }),
            stun: this.hasTrait(traits, "stun"),
            // Core folio 79: a Radiation weapon doses whoever it hits, which only the apply path knows.
            radiation: this.hasTrait(traits, "radiation"),
            // RH folio 106 and HG folio 30: an ion hit meets no armour, on a robot or on a ship.
            ion: this.hasTrait(traits, "ion"),
            // Core p.78: most Destructive weapons say so in the score itself, which the card reads.
            destructive: this.hasTrait(traits, "destructive"),
            blast: this.hasTrait(traits, "blast"),
            // Poison and Diseased become an Item the DEFENDER owns, built on the apply path.
            hazards: hazardTraits(traits)
        };
    }

    /** The face every lower damage die counts as, or 0; never a missile, a torpedo or a loaded round. */
    static yieldFloor(traits, { weapon = null, missile = false } = {}) {
        if ( missile || this.isMissileWeapon(weapon) || weapon?.system?.round ) return 0;
        const key = Object.keys(YIELD_FLOORS).find(slug => this.hasTrait(traits, slug));
        return key ? YIELD_FLOORS[key] : 0;
    }

    static yieldTrait(floor) {
        return Object.keys(YIELD_FLOORS).find(slug => YIELD_FLOORS[slug] === floor) ?? null;
    }

    /** The key a skill modifier is filed under, derived from the free-text Item name. */
    static skillSlug(name) {
        return String(name ?? "").slugify({ strict: true });
    }

    static isSkillSlug(key) {
        return /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(key);
    }

    /** The slug of a skill's identity, whatever language names it: `gun-combat-slug` for any name of Gun Combat (slug). */
    static skillKey(name) {
        const id = resolveSkill(name);
        if (!id) return this.skillSlug(name);
        const tail = id.speciality ?? (id.typed ? this.skillSlug(id.typed) : "");
        return tail ? `${id.skill}-${tail}` : id.skill;
    }

    /** A skill name as this client reads it: each part in the client's language (its first spelling), kept as stored where it already is. */
    static skillLabel(name) {
        const text = String(name ?? "");
        const id = resolveSkill(text);
        if (!id) return text;
        const split = id.speciality || id.typed ? /^(.+?)\s*\(([^)]+)\)$/.exec(text.trim()) : null;
        const part = (stored, key) => {
            const label = game.i18n.localize(key).split("|")[0].trim();
            return (skillWords(stored) === skillWords(label)) ? stored.trim() : label;
        };
        const skill = part(split?.[1] ?? text, `MGT2.Skills.${id.skill}.name`);
        const speciality = id.speciality ? part(split[2], `MGT2.Skills.${id.skill}.${id.speciality}`) : id.typed;
        return speciality ? `${skill} (${speciality})` : skill;
    }

    static isSkillOrSpecialityOf(name, slug) {
        return !!slug && [name, this.skillParent(name)].some(one => !!one && (this.skillKey(one) === slug));
    }

    /**
     * Whether a skill Item answers a requirement written as a bare skill name, in any language the vocabulary
     * knows. Neither case nor how the words are separated decides: `JackOfAllTrades` is Jack-of-All-Trades.
     * A longer name answers unless a word follows: `Pilot (small craft)` and `Expert 2` do, `Awareness Shield` does not.
     */
    static matchesSkill(name, required) {
        const skill = canonicalSkillWords(name);
        const wanted = canonicalSkillWords(required);
        if (!skill || !wanted) return false;
        return (skill === wanted) || (skill.replaceAll(" ", "") === wanted.replaceAll(" ", ""))
            || (skill.startsWith(wanted) && /^(\s*[^\s\p{L}\p{N}]|\s+\p{N})/u.test(skill.slice(wanted.length)));
    }

    /** `matchesSkill` for a skill Item: a `Pilot` whose field says `spacecraft` is `Pilot (spacecraft)` too. */
    static matchesSkillItem(item, required) {
        const speciality = item?.system?.skill?.speciality;
        return this.matchesSkill(item?.name, required) || (!!speciality
            && !this.nameStatesSpeciality(item.name, speciality)
            && this.matchesSkill(`${item.name} (${speciality})`, required));
    }

    /** The skill a requirement names a speciality of — `Pilot` for `Pilot (small craft)` — or null. */
    static skillParent(required) {
        const split = /^(.+?)\s*\(([^)]+)\)$/.exec(String(required ?? "").trim());
        return (split && (split[2].trim().toLowerCase() !== "any")) ? split[1].trim() : null;
    }

    /** One typed skill read as a grant, `Gun Combat 1`; with no trailing number it takes `level`. */
    static skillEntry(text, level = 1) {
        const label = String(text ?? "").trim();
        const match = label.match(/^(.*?)\s+(\d+)$/);
        return match ? { label, name: match[1].trim(), level: Number(match[2]) } : { label, name: label, level };
    }

    /** A typed list split on commas and line breaks, each entry read by `skillEntry`. */
    static skillEntries(text, level = 1) {
        return String(text ?? "").split(/[,\n]/).map(entry => entry.trim()).filter(entry => entry)
            .map(entry => this.skillEntry(entry, level));
    }

    /** The best level among skill Items answering a requirement, or **null for not proficient**. */
    static skillLevel(items, required) {
        let best = null;
        for (const item of items ?? []) {
            if ((item.type !== "talent") || (item.system.subType !== "skill")) continue;
            if (this.matchesSkillItem(item, required)) best = Math.max(best ?? 0, item.system.level ?? 0);
        }
        return best ?? this.skillFallback(items, required)?.dm ?? null;
    }

    /** The roll prompt's key for a skill held only in specialities, at level 0. */
    static otherSpecialityKey(parent) {
        return `P0:${canonicalSkillWords(parent)}`;
    }

    static isOtherSpecialityKey(value) {
        return String(value ?? "").startsWith("P0:");
    }

    /**
     * Core folio 58: a skill held only in specialities is level 0 for every other check in it, so each
     * such skill is a prompt entry of its own. A skill held under its bare name needs none.
     */
    static otherSpecialities(items) {
        const skills = [...(items ?? [])].filter(item => (item.type === "talent") && (item.system.subType === "skill"));
        const parents = new Map();
        for (const item of skills) {
            const parent = this.skillParent(item.name) ?? (item.system.skill?.speciality ? item.name.trim() : null);
            const key = parent && this.otherSpecialityKey(parent);
            if (key && !parents.has(key)) parents.set(key, parent);
        }
        for (const item of skills) {
            const bare = !this.skillParent(item.name) && !item.system.skill?.speciality;
            if (bare) parents.delete(this.otherSpecialityKey(item.name));
        }
        return [...parents].map(([key, parent]) => ({ _id: key, term: parent, dm: 0,
            name: game.i18n.format("MGT2.Items.OtherSpeciality", { skill: this.skillLabel(parent) }) }));
    }

    /**
     * What a check on a speciality no Item answers falls back on (folio 58): the skill's bare-named
     * Item, or its other-speciality entry at 0; null when the Traveller holds the skill in no form.
     * @returns {{_id: string, name: string, term: string, dm: number, item: Item|null}|null}
     */
    static skillFallback(items, required) {
        const parent = this.skillParent(required);
        if (!parent) return null;
        const skills = [...(items ?? [])].filter(item => (item.type === "talent") && (item.system.subType === "skill"));
        const bare = skills.filter(item => !this.skillParent(item.name) && !item.system.skill?.speciality
            && this.matchesSkill(item.name, parent)).sort((a, b) => (b.system.level ?? 0) - (a.system.level ?? 0))[0];
        if (bare) return { _id: bare.id, name: bare.name, term: bare.name, dm: bare.system.level ?? 0, item: bare };
        const entry = this.otherSpecialities(skills).find(other => other._id === this.otherSpecialityKey(parent));
        return entry ? { ...entry, item: null } : null;
    }

    /** One number out of the three shapes a Tech Level is stored in. @returns {number|null} */
    static tlNumber(value) {
        if (typeof value === "number") return Number.isFinite(value) ? value : null;
        const digits = /(\d+)/.exec(value ?? "");
        return digits ? Number(digits[1]) : null;
    }

    /**
     * Whether software can run on this thing — a `computer` Item always, and a **fitted augment
     * carrying a Processing figure** too.
     */
    static runsSoftware(item) {
        if (item?.type === "computer") return true;
        // Worn, not carried: a suit in the locker runs nothing, as it protects against nothing.
        if (item?.type === "armor") {
            return (item.system?.equipped === true) && (item.system?.processing !== null);
        }
        if (item?.type !== "equipment") return false;
        // An augment in a med-kit is in nobody's skull; a comm is carried, the way a computer is.
        return ((item.system?.processing ?? null) !== null)
            && ((item.system.subType !== "augment") || (item.system.equipped === true));
    }

    /** The Processing a host offers. */
    static processing(item) {
        return item?.system?.processing ?? 0;
    }

    /** Core p.112's specialised rating, read off the same hosts as the Processing score. */
    static specialised(item) {
        return item?.system?.specialised;
    }

    /** Whether a skill Item's name already ends in its own speciality. */
    static nameStatesSpeciality(name, speciality) {
        const label = String(name ?? "").trim().toLowerCase();
        const tail = String(speciality ?? "").trim().toLowerCase();
        return !!tail && label.endsWith(`(${tail})`);
    }

    /** A named modifier contribution reads either straight or through its substitutions. */
    static modifierLabel(source) {
        if ( !source.params ) return game.i18n.localize(source.label);
        return source.plural
            ? this.plural(source.label, Number(source.params[source.plural]), source.params)
            : game.i18n.format(source.label, source.params);
    }

    /**
     * Core folio 77: the band a shot falls in, measured against the weapon's own Range score — a
     * quarter of it is Short, up to it is normal, twice is Long, four times is Extreme and beyond
     * that is out of range.
     * @returns {{key: string, dm: number, min: number, max: number|null, forced: boolean}|null}
     */
    static rangeBand(distance, range, threshold = 0) {
        const shot = this.getNumberFromInput(distance);
        const score = this.getNumberFromInput(range);
        if (!(shot > 0) || !(score > 0)) return null;

        let key;
        if (shot > score * 4) key = "out";
        else if (shot <= score / 4) key = "short";
        else if (shot <= score) key = "normal";
        else if (shot <= score * 2) key = "long";
        else key = "extreme";

        const extreme = MGT2.RangeBands.extreme;
        const forced = (key !== "out") && (threshold > 0) && (shot > threshold)
            && (MGT2.RangeBands[key].dm > extreme.dm);
        const band = forced ? extreme : MGT2.RangeBands[key];
        const bounds = {
            short: [0, score / 4],
            normal: [score / 4, score],
            long: [score, score * 2],
            extreme: [score * 2, score * 4],
            out: [score * 4, null]
        }[key];
        return { key: forced ? "extreme" : key, dm: band.dm, min: bounds[0], max: bounds[1], forced };
    }

    /**
     * The space combat band a distance falls in (Core p.165), and what that band is worth: the
     * attack DM (p.167), the Thrust a change of band costs (p.166), and whether the exchange
     * resolves as a dogfight.
     * @param {number|string} distance   Kilometres
     * @returns {{key: string, dm: number|null, thrust: number, dogfight: boolean, max: number|null}|null}
     */
    static shipRangeBand(distance) {
        const km = this.getNumberFromInput(distance);
        if (!(km >= 0)) return null;
        const entry = Object.entries(MGT2.ShipRangeBands)
            .find(([, band]) => (band.maxKm === null) || (km <= band.maxKm));
        if (!entry) return null;
        const [key, band] = entry;
        return {
            key, dm: band.attackDM, thrust: band.thrust,
            dogfight: band.dogfight, max: band.maxKm
        };
    }

    static getDifficultyValue(difficulty) {
        return MGT2.DifficultyTargets[difficulty] ?? 0;
    }

    /** The number a check is measured against. @returns {{value: number, assumed: boolean}} */
    static getEffectTarget(difficulty) {
        const value = this.getDifficultyValue(difficulty);
        if (value > 0) return { value, assumed: false };
        return { value: MGT2.DifficultyTargets.Average, assumed: true };
    }

    /** Core p.63: what the Effect of the previous check is worth as a DM on the one it feeds. */
    static taskChainDM(effect) {
        const rung = MGT2.TaskChain.find(row =>
            ((row.min === null) || (effect >= row.min)) && ((row.max === null) || (effect <= row.max)));
        return rung?.dm ?? 0;
    }

    /** The Effect Results band (Core p.61) a margin of success falls in. */
    static getEffectBand(effect) {
        return Object.values(MGT2.EffectBands).find(
            band => (band.min === null || effect >= band.min) && (band.max === null || effect <= band.max));
    }

    /** Taking longer over a task grants DM+2, rushing it DM-2. */
    static getTimeframeDM(timeframe) {
        if (timeframe === "Slower") return 2;
        if (timeframe === "Faster") return -2;
        return 0;
    }

    static getDifficultyDisplay(difficulty) {
        // The localised label already carries the target ("Average (8)"), because the same strings
        // feed the difficulty dropdowns.
        if (MGT2.DifficultyTargets[difficulty] === undefined) return null;
        return game.i18n.localize(MGT2.Difficulty[difficulty]);
    }

    static getRangeDisplay(range) {
        // A weapon with no printed range stores null, and Number(null) is 0 rather than NaN.
        if (range.value === null || range.value === undefined || range.value === "") return null;

        const value = Number(range.value);

        if (isNaN(value)) return null;

        let label;
        if (range.unit !== null && range.unit !== undefined && range.unit !== "")
            label = game.i18n.localize(`MGT2.MetricRange.${range.unit}`).toLowerCase();
        else
            label = "";

        return `${value}${label}`;
    }

    static getWeightLabel() {
        return game.i18n.localize("MGT2.MetricSystem.Weight.kg");
    }

    /**
     * A mass as it is read at the table: kilograms below a tonne, tonnes from 1000 kg, as the
     * Central Supply Catalogue prints its artillery and vehicle weapons. Storage stays in kg.
     * @param {number} kg
     * @returns {{value: number, unit: string}}
     */
    static weightParts(kg) {
        const tonnes = Math.abs(kg) >= 1000;
        return {
            value: this.roundWeight(tonnes ? kg / 1000 : kg),
            unit: game.i18n.localize(`MGT2.MetricSystem.Weight.${tonnes ? "t" : "kg"}`)
        };
    }

    /** {@link MGT2Helper.weightParts} joined into one string, `0.25 kg` or `2.5 t`. */
    static formatWeight(kg) {
        const { value, unit } = this.weightParts(kg);
        return `${value} ${unit}`;
    }

    static getIntegerFromInput(data) {
        return Math.trunc(this.getNumberFromInput(data));
    }

    static getNumberFromInput(data) {
        if (data === undefined || data === null) return 0;

        if (typeof data === "string") {
            // Every string reaching here is a distance, a quantity or a percentage, none of which is
            // written with grouping — so a comma is always the decimal point, and a pasted − is a minus.
            const converted = Number(data.replace(/\s+/g, "").replace(/,/g, ".").replace(/−/g, "-"));
            if (isNaN(converted))
                return 0;

            return converted;
        }

        const converted = Number(data);

        if (isNaN(converted))
            return 0;

        return converted;
    }

    /** Weights are stored and displayed to two decimals: the catalogues print 0.25 kg. */
    static roundWeight(weight) {
        return Math.round(weight * 100) / 100;
    }

    static getDataFromDropEvent(event) {
        try {
            return JSON.parse(event.dataTransfer?.getData("text/plain"));
        } catch {
            return false;
        }
    }

    /** The drag in flight, cached from `dragstart`. */
    static watchDrags() {
        if ( MGT2Helper.#watchingDrags ) return;
        MGT2Helper.#watchingDrags = true;
        // Subclass whatever is installed rather than the base class, so a module that has also
        // overridden it still composes.
        const Base = CONFIG.ux.DragDrop;
        CONFIG.ux.DragDrop = class MGT2DragDrop extends Base {
            /** @inheritDoc */
            _handleDragStart(event) {
                super._handleDragStart(event);
                MGT2Helper.#dragged = MGT2Helper.getDataFromDropEvent(event) || null;
            }
        };

        // Clearing the pointer feedback belongs to the same watcher: `dragleave` does not fire when
        // a drag ends outside every zone, so a refused cell would keep its red until the next one.
        const clear = () => {
            MGT2Helper.#dragged = null;
            for ( const node of document.querySelectorAll("[data-accept].over, [data-accept].deny") ) {
                node.classList.remove("over", "deny");
            }
        };
        document.addEventListener("dragstart", () => { MGT2Helper.#dragged = null; }, true);
        document.addEventListener("dragstart", event => {
            MGT2Helper.#dragged ??= MGT2Helper.getDataFromDropEvent(event) || null;
        });
        document.addEventListener("dragend", clear, true);
        document.addEventListener("drop", clear, true);
    }

    static #watchingDrags = false;
    static #dragged = null;

    /**
     * Does a zone take what is being dragged? @returns {boolean}
     * @param {HTMLElement} zone   Carrying `data-accept`, a space-separated list
     * @param {object} [data]      A drop payload, `{type, uuid}`
     */
    static dropAccepted(zone, data) {
        const accept = zone?.dataset.accept;
        const dragged = data ?? MGT2Helper.#dragged;
        if ( !accept || !dragged?.uuid ) return false;
        let record = null;
        try { record = foundry.utils.fromUuidSync(dragged.uuid); } catch { return false; }
        if ( dragged.type === "Token" ) record = record?.actor; // A token has no type of its own: the zone names its actor's.
        // A compendium entry answers with its index record, which carries the type and nothing else.
        return record?.type ? accept.split(/\s+/).includes(`${dragged.type}.${record.type}`) : false;
    }

    static async getItemDataFromDropData(dropData) {
        let item;
        if (Object.hasOwn(dropData, "uuid")) {
            item = await fromUuid(dropData.uuid);
        } else {
            item = await fromUuid(`${dropData.type}.${dropData.data._id}`);
        }

        if (!item) {
            throw new Error(game.i18n.localize("MGT2.Errors.CouldNotFindItem").replace("_ITEM_ID_", dropData.uuid));
        }
        if (item.pack) {
            const pack = game.packs.get(item.pack);
            item = await pack?.getDocument(item._id);
        }
        return foundry.utils.deepClone(item);
    }

    static skillSpeciality(item) {
        const named = /\(([^)]+)\)$/.exec(String(item?.name ?? "").trim())?.[1].trim() ?? "";
        return item?.system?.skill?.speciality || ((named.toLowerCase() === "any") ? "" : named);
    }

    static isPsionicTalent(name) {
        return MGT2.PsionicTraining.talents.some(talent => talent.skills.some(skill => this.matchesSkill(name, skill)));
    }

    /** ACS1 folio 275: PSI aged to 0 ends every psionic ability, held as a power or as a skill. */
    static psiBarred(actor, item) {
        return !!item && (actor?.system.states?.psiLost === true)
            && ((item.system?.subType === "psionic") || this.isPsionicTalent(item.name));
    }

    static tableWord(table) {
        const stem = table.replace(/^assignment\.\d+$/, "assignment");
        const key = MGT2.ProvenanceTables[stem] ?? MGT2.CreationSteps[stem];
        return (typeof key === "string") ? game.i18n.localize(key) : table;
    }

    /**
     * A dropped document as a creation payload: `getItemDataFromDropData` hands back a clone that
     * still carries the source's id, and creating with it would collide with the original.
     * @returns {object}
     */
    static stripIds(source) {
        let data;
        try { data = source.toJSON(); } catch { data = source; }
        delete data._id;
        delete data.id;
        return data;
    }
}
