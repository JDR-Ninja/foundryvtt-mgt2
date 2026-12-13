import { MGT2Helper } from "./helper.js";
import { englishSkillName, SKILL_NAMES } from "./skill-identity.js";

/** The client setting that moves a sheet to its combat view while its actor fights. */
export const FOLLOW_COMBAT_SETTING = "skillsFollowCombat";

const INDEX_FIELDS = ["system.subType", "system.skill.speciality", "flags.mgt2.demo"];

const isSkill = entry => (entry.type === "talent") && (entry.system?.subType === "skill") && !entry.flags?.mgt2?.demo;
const sameName = (a, b) => MGT2Helper.skillKey(a) === MGT2Helper.skillKey(b);

/** Every skill name the world knows, reduced to its parent: the vocabulary, the world's Items, the readable compendiums. */
export class SkillNames {

    static #packed = [];

    static #known = [];

    /** The parent names, once each and sorted; read while a sheet renders, so it fetches nothing. @type {string[]} */
    static get names() {
        return this.#known;
    }

    /** The compendiums this client may read, each index loaded here and never during a render. */
    static async build() {
        const names = [];
        for ( const pack of SkillNames.#packs() ) {
            names.push(...(await SkillNames.#index(pack)).filter(isSkill).map(entry => entry.name));
        }
        SkillNames.#packed = names;
        SkillNames.#refresh();
    }

    /** A world skill Item was created, renamed or deleted. */
    static worldChanged(item) {
        if ( !item.parent && !item.pack && (item.type === "talent") ) SkillNames.#refresh();
    }

    /** The world's Item of that name, else a readable compendium's, else null: resolved on the click that copies it. */
    static async source(name) {
        // A bare name wants the bare skill, never a speciality stored in the field.
        const special = Boolean(MGT2Helper.skillParent(name));
        const bare = entry => isSkill(entry) && sameName(entry.name, name) && (special || !entry.system?.skill?.speciality);
        const world = game.items.find(bare);
        if ( world ) return world;
        for ( const pack of SkillNames.#packs() ) {
            const entry = (await SkillNames.#index(pack)).find(bare);
            if ( entry ) return pack.getDocument(entry._id);
        }
        return null;
    }

    static #packs() {
        return game.packs.filter(pack => (pack.documentName === "Item") && pack.visible);
    }

    static async #index(pack) {
        return pack.getIndex({ fields: INDEX_FIELDS }).catch(() => []);
    }

    static #refresh() {
        const found = new Map();
        const world = game.items.filter(isSkill).map(item => item.name);
        const listed = Object.keys(SKILL_NAMES).map(skill => englishSkillName({ skill }));
        for ( const name of [...listed, ...world, ...SkillNames.#packed] ) {
            const parent = (MGT2Helper.skillParent(name) ?? String(name ?? "")).trim();
            const key = MGT2Helper.skillKey(parent);
            if ( key && !found.has(key) && !MGT2Helper.isPsionicTalent(parent) ) found.set(key, parent);
        }
        const label = MGT2Helper.skillLabel.bind(MGT2Helper);
        const known = [...found.values()].sort((a, b) => label(a).localeCompare(label(b), game.i18n.lang));
        if ( known.join("\n") === SkillNames.#known.join("\n") ) return;
        SkillNames.#known = known;
        for ( const app of foundry.applications.instances.values() ) app.skillNamesChanged?.();
    }
}

/** Open sheets settle their view again when a fight starts or ends, or the option or the scene changes. */
export function followFight() {
    for ( const app of foundry.applications.instances.values() ) app.followFight?.();
}

export function registerSkillViews() {
    Hooks.once("ready", () => SkillNames.build());
    for ( const hook of ["createItem", "updateItem", "deleteItem"] ) Hooks.on(hook, item => SkillNames.worldChanged(item));
    for ( const hook of ["createCombat", "deleteCombat", "createCombatant", "deleteCombatant"] ) Hooks.on(hook, followFight);
    Hooks.on("updateCombat", (combat, changed) => {
        if ( ("active" in changed) || ("scene" in changed) ) followFight();
    });
    Hooks.on("canvasReady", followFight);
}
