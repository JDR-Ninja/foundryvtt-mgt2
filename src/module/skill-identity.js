import { SKILL_NAMES } from "./skill-names.js";

/** Whether a name is looked up with its accents folded, `Medecine` for `Médecine`; the gate fails while folding collides. */
export const FOLD_ACCENTS = true;

// A skill name as `matchesSkill` reads it: any run of spaces, hyphens or underscores is one space, and
// a name pasted from a rulebook can carry a soft hyphen, a non-breaking hyphen or a dash.
export const skillWords = name => String(name ?? "").toLowerCase().replaceAll("\u00ad", "")
    .replace(/[\s_\u2010-\u2015\u2212-]+/g, " ").trim();

const SPECIALITY = /^(.+?)\s*\(([^)]+)\)$/;

/** The form a name is looked up under: its words run together, its accents folded when `fold`. */
export function vocabularyKey(name, fold = FOLD_ACCENTS) {
    const words = skillWords(name).replaceAll(" ", "");
    return fold ? words.normalize("NFD").replace(/\p{M}/gu, "") : words;
}

/** Every name of a table in every language, by lookup key: the identities each answers to. A name `A|B` answers to both. */
export function vocabularyIndex(names = SKILL_NAMES, fold = FOLD_ACCENTS) {
    const skills = new Map();
    const specialities = new Map();
    const add = (map, text, id) => {
        const key = vocabularyKey(text, fold);
        if ( !key ) return;
        if ( !map.has(key) ) map.set(key, new Set());
        map.get(key).add(id);
    };
    for ( const [skill, entry] of Object.entries(names) ) {
        const own = new Map();
        specialities.set(skill, own);
        for ( const [key, labels] of Object.entries(entry) ) {
            for ( const text of labels.flatMap(label => label.split("|")) ) {
                (key === "name") ? add(skills, text, skill) : add(own, text, key);
            }
        }
    }
    return { skills, specialities };
}

let INDEX = vocabularyIndex();
const RESOLVED = new Map();

/** Reads `SKILL_NAMES` again after its arrays were changed in place. */
export function rebuildSkillIndex() {
    INDEX = vocabularyIndex();
    RESOLVED.clear();
}

/**
 * The identity a skill name answers to in any language, or null for a name the vocabulary does not know.
 * @returns {{skill: string, speciality: string|null, typed: string}|null}   `typed`: an unknown speciality as written
 */
export function resolveSkill(name) {
    const text = String(name ?? "").trim();
    if ( RESOLVED.has(text) ) return RESOLVED.get(text);
    let found = null;
    const whole = INDEX.skills.get(vocabularyKey(text));
    if ( whole ) found = { skill: [...whole][0], speciality: null, typed: "" };
    else {
        const split = SPECIALITY.exec(text);
        const skill = split && INDEX.skills.get(vocabularyKey(split[1]));
        if ( skill ) {
            const id = [...skill][0];
            const typed = split[2].trim();
            const speciality = INDEX.specialities.get(id)?.get(vocabularyKey(typed));
            found = { skill: id, speciality: speciality ? [...speciality][0] : null, typed: speciality ? "" : typed };
        }
    }
    RESOLVED.set(text, found);
    return found;
}

/** A name as `matchesSkill` compares it: the English name of its identity, else the name itself. */
export function canonicalSkillWords(name) {
    const id = resolveSkill(name);
    if ( !id ) return skillWords(name);
    const english = SKILL_NAMES[id.skill].name[0];
    const speciality = id.speciality ? SKILL_NAMES[id.skill][id.speciality][0] : id.typed;
    return skillWords(speciality ? `${english} (${speciality})` : english);
}

/** The English name of an identity, `Gun Combat (Slug)`. */
export function englishSkillName(id) {
    const speciality = id.speciality ? SKILL_NAMES[id.skill][id.speciality][0] : id.typed;
    const name = SKILL_NAMES[id.skill].name[0];
    return speciality ? `${name} (${speciality})` : name;
}

export { SKILL_NAMES };
