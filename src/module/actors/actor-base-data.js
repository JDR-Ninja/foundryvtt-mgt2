import { MGT2 } from "../config.js";
import { LocalDocumentField } from "../datamodels.js";
import { MGT2Helper } from "../helper.js";
import { Rules } from "../rules.js";
import { CUSTOM_KEY, buildHazardItem, buildTraitMap, createTraitsField, hazardTraits, resolveDamageResponse,
    traitConditional, traitLabel } from "../traits.js";

const fields = foundry.data.fields;

// Core p.9's ladder by score. From 15 it is +3, and +1 per 3 more under `highCharacteristics` (Companion p.4).
const DM_LADDER = [-3, -2, -2, -1, -1, -1, 0, 0, 0, 1, 1, 1, 2, 2, 2];

// Core folio 228: the reserve stands still for three hours, then returns a point an hour.
const PSI_RECOVERY_DELAY = 3;

// The only Active-Effect sink for a standing check DM; `region-behaviors.js` is what writes it.
const CHECK_EFFECT_PATH = "system.modifiers.check.effect";
const SKILL_EFFECT_PATH = /^system\.modifiers\.skills\.([^.]+)\./;

// One warning per sub-type and key: the chain is walked on every prepare.
const warnedLinks = new Set();

/** A characteristic stores its score and its wound; the other four numbers derive. */
export function createCharacteristicField(show = true) {
    return new fields.SchemaField({
        base: new fields.NumberField({ required: true, nullable: false, integer: true, min: 0, initial: 0 }),
        damage: new fields.NumberField({ required: true, nullable: false, integer: true, min: 0, initial: 0 }),
        auto: new fields.NumberField({ required: true, nullable: false, integer: true, initial: 0 }),
        effect: new fields.NumberField({ required: true, nullable: false, integer: true, initial: 0 }),
        max: new fields.NumberField({ required: false, nullable: false, integer: true, min: 0, initial: 0 }),
        value: new fields.NumberField({ required: false, nullable: false, integer: true, min: 0, initial: 0 }),
        show: new fields.BooleanField({ required: false, initial: show })
    });
}

/** The identity block of a sub-type that is somebody rather than something. */
export function withPersonal() {
    return {
        personal: new fields.SchemaField({
            title: new fields.StringField({ required: false, blank: true, trim: true, initial: "" }),
            // The embedded Item, or the name a table shipping no content typed instead.
            species: new LocalDocumentField(foundry.documents.BaseItem, {
                required: false, blank: true, trim: true, initial: "", fallback: true }),
            age: new fields.StringField({ required: false, blank: true, trim: true, initial: "" }),
            // Identity, and free: what the sheet prints, and what a statblock's printed GENDER line
            // transcribes. Nothing mechanical reads it.
            gender: new fields.StringField({ required: false, blank: true, trim: true, initial: "" }),
            // Mechanics, and closed: which row of a species' sexed laws answers for this Traveller, out
            // of the species Item's `frame.sexes`; a species declaring none puts no control on the sheet.
            sex: new fields.StringField({ required: false, blank: true, trim: true, initial: "" }),
            pronouns: new fields.StringField({ required: false, blank: true, trim: true, initial: "" }),
            homeworld: new fields.StringField({ required: false, blank: true, trim: true, initial: "" })
        })
    };
}

/** A modifier accumulator: an Active Effect, a computed bonus and the referee's own entry, and their total. */
export function createModifierField() {
    return new fields.SchemaField({
        custom: new fields.NumberField({ required: true, nullable: false, integer: true, initial: 0 }),
        auto: new fields.NumberField({ required: true, nullable: false, integer: true, initial: 0 }),
        effect: new fields.NumberField({ required: true, nullable: false, integer: true, initial: 0 }),
        dm: new fields.NumberField({ required: true, nullable: false, integer: true, initial: 0 })
    });
}

/**
 * What every Actor sub-type shares: a damage pool drained along an ordered chain of
 * characteristics, and the DM ladder that reads them.
 * @extends {foundry.abstract.TypeDataModel}
 */
export class ActorBaseData extends foundry.abstract.TypeDataModel {

    /** The chain a new actor of this sub-type starts with. */
    static DEFAULT_DAMAGE_ORDER = [];

    /** Core p.77: whether an Effect 6+ attack always inflicts at least one point. */
    static EFFECT_FLOOR = true;

    /** Which characteristic a new actor rolls Initiative off; blank hands it to `initiative.flat`. */
    static DEFAULT_INITIATIVE = "";

    /** The characteristics whose current values set the encumbrance cap (Core p.98). */
    static ENCUMBRANCE_LINKS = ["strength", "endurance"];

    /** Core p.79 names END as the only characteristic Stun reaches; blank stuns the chain's first link. */
    static STUN_LINK = "";

    /** Core p.83: the characteristics that recover a point a day outside the physical wound. */
    static MENTAL_LINKS = [];

    /** The scale before any trait speaks; `spacecraft` overrides it permanently (Core p.167). */
    static SCALE = "ground";

    static defineSchema() {
        const damageOrder = [...this.DEFAULT_DAMAGE_ORDER];
        return {
            // Summed over the chain on every prepare; declared only for the token-bar reason above.
            life: new fields.SchemaField({
                value: new fields.NumberField({ required: false, nullable: false, initial: 0, integer: true }),
                max: new fields.NumberField({ required: false, nullable: false, initial: 0, integer: true }),
                damage: new fields.NumberField({ required: false, nullable: false, initial: 0, integer: true })
            }),
            // Clamped to `life.damage` on every prepare: an hour of rest clears exactly this (Core p.79).
            stun: new fields.NumberField({ required: false, nullable: false, initial: 0, min: 0, integer: true }),
            notes: new fields.HTMLField({ required: false, blank: true, trim: true, initial: "" }),

            // A Traveller's traits come from their species, so that is where a new entry starts.
            traits: createTraitsField("species"),

            modifiers: new fields.SchemaField({
                check: createModifierField(),
                // Core p.74 makes Initiative the Effect of a DEX or INT check, so a printed `Initiative -2`
                // has no sink beside it: `check` would hit every check that species makes.
                initiative: createModifierField(),
                // Keyed by a free-text skill's slug; `validateKey` drops a typo rather than storing it.
                skills: new fields.TypedObjectField(createModifierField(),
                    { initial: {}, validateKey: MGT2Helper.isSkillSlug })
            }),

            config: new fields.SchemaField({
                // Ordered, no duplicates: damage fills each link before moving to the next.
                damageOrder: new fields.ArrayField(
                    new fields.StringField({ required: true, blank: false }),
                    { initial: damageOrder }),
                // A creature has no DEX and Fast Metabolism (+X) hands the DM directly (Core p.85),
                // so `flat` is read whenever `characteristic` is blank.
                initiative: new fields.SchemaField({
                    characteristic: new fields.StringField({
                        required: false, blank: true, initial: this.DEFAULT_INITIATIVE }),
                    flat: new fields.NumberField({
                        required: false, nullable: false, integer: true, initial: 0 })
                })
            })
        };
    }

    /** The lookup behind the pointer is what makes a world whose pointer was never written work. */
    get species() {
        const linked = this.personal?.species;
        if ( linked instanceof foundry.documents.BaseItem ) return linked;
        return this.parent?.items.find(item => item.type === "species") ?? null;
    }

    /** Which of them SPEAK: one, unless a sub-variant is allowed to add to its parent species. */
    get speciesItems() {
        const all = this.parent?.items.filter(item => item.type === "species") ?? [];
        return Rules.on("speciesModifiersStack") ? all : all.slice(0, 1);
    }

    /**
     * What a species calls the slots it fills, keyed by characteristic: Core p.52's aliens print
     * their own name and abbreviation where the generic roster would read Other or Charm.
     * @returns {Record<string, {label?: string, short?: string}>}
     */
    get characteristicNames() {
        const names = {};
        for ( const item of this.speciesItems ) {
            for ( const row of item.system.characteristicRolls ?? [] ) {
                if ( !row.characteristic || !(row.label || row.short) ) continue;
                const named = names[row.characteristic] ??= {};
                if ( row.label ) named.label = row.label;
                if ( row.short ) named.short = row.short;
            }
        }
        return names;
    }

    /** The roster, off the schema — a config dictionary only ever describes one sub-type's. */
    get characteristicKeys() {
        return Object.keys(this.schema.fields.characteristics?.fields ?? {});
    }

    /**
     * Whether this actor shows a characteristic — the world decides whether it exists at this table
     * at all, the actor whether it shows one that does.
     */
    isCharacteristicShown(key) {
        if ((key === "hits") && this.hitsRuleApplies) return true;
        return (this.characteristics[key]?.show === true) && Rules.characteristic(key);
    }

    /** Somebody rather than a creature or a craft: who the world's Hits rule reaches. */
    get isPerson() {
        return false;
    }

    get hitsRuleApplies() {
        return this.isPerson && Rules.on("travellerHits");
    }

    /** The rule and a pool to put it on: a person with no Hits typed keeps the stored chain. */
    get hitsInForce() {
        return this.hitsRuleApplies && (this.characteristics.hits?.max > 0);
    }

    /** STR + DEX + END at their maxima, the figure the Hits rule's pool is typed from. */
    get hitsFromCharacteristics() {
        return MGT2.PhysicalCharacteristics.reduce((sum, key) => sum + (this.characteristics[key]?.max ?? 0), 0);
    }

    /** Write that figure as the pool's base, once: nothing derives into it afterwards. */
    async setHitsFromCharacteristics() {
        if (!this.characteristics.hits) return;
        return this.parent.update({ "system.characteristics.hits.base": this.hitsFromCharacteristics });
    }

    /** Whether switching the Hits rule `on`, or off, leaves a wound where damage no longer goes. */
    hitsStranded(on) {
        const hits = this.characteristics.hits;
        const stored = this.config.damageOrder;
        if (!this.isPerson || !(hits?.max > 0)) return false;
        if (!on) return (hits.damage > 0) && !stored.includes("hits");
        return stored.some(key => (key !== "hits") && (this.characteristics[key]?.damage > 0));
    }

    /**
     * Which of them a check may be ROLLED on, which is not which the sheet shows: `hull` and `hits`
     * run the DM ladder like the rest, so the prompt was offering "Hull — 240 (+3)".
     * @type {string[]}
     */
    get rollableCharacteristics() {
        return this.characteristicKeys.filter(key =>
            this.isCharacteristicShown(key) && !(key in MGT2.DamageTracks));
    }

    /** Hits under the world's rule, else the stored chain less any link this sub-type does not declare (NaN otherwise). */
    get damageChain() {
        if (this.hitsInForce) return ["hits"];
        const chain = [];
        for (const key of this.config.damageOrder) {
            if (key in this.characteristics) chain.push(key);
            else this.#warnUnknownLink(key);
        }
        return chain;
    }

    #warnUnknownLink(key) {
        const id = `${this.parent?.type}.${key}`;
        if (warnedLinks.has(id)) return;
        warnedLinks.add(id);
        console.warn(`mgt2 | damage chain link "${key}" is not a characteristic of "${this.parent?.type}" and is ignored`);
    }

    /** The links carrying a wound, which every healing procedure divides among; one taken before the Hits rule stays. */
    get damagedLinks() {
        const chain = this.damageChain;
        const links = this.hitsInForce ? [...chain, ...MGT2.PhysicalCharacteristics] : chain;
        return links.filter(key => this.characteristics[key]?.damage > 0);
    }

    /** Which link Stun damage drains. @type {string|null} */
    get stunLink() {
        const chain = this.damageChain;
        const named = this.constructor.STUN_LINK;
        if (named && chain.includes(named)) return named;
        return chain[0] ?? null;
    }

    /** Protection worn or built in, subtracted from every wound. */
    get protection() {
        return this.inventory?.armor ?? 0;
    }

    /**
     * The Protection this attack meets: one number for a person, the struck facing for a vehicle
     * (Core p.140), none at all for a critical.
     */
    protectionAgainst(options = {}) {
        if (options.ignoreArmour) return 0;
        // CSC folio 18: worn armour meets a type it names with its second score instead of its first.
        let swap = 0;
        for (const item of this.parent.items) {
            if ((item.type === "armor") && (item.system.equipped === true)) {
                swap += item.system.protectionAgainst(options.damageType) - (+item.system.protection || 0);
            }
        }
        // RH folio 32: a printed Armour trait's second score adds to its first.
        const printed = traitConditional(this.traitMap?.armour);
        const reflec = Array.from(options.damageType ?? []).some(type => printed?.types.includes(type));
        return this.protection + swap + (reflec ? printed.score : 0);
    }

    /** The hardest difficulty this actor may attempt. */
    get taskCeiling() {
        return null;
    }

    /** The vocabulary a new trait typed on this actor starts in. */
    get traitFamily() {
        return this.schema.fields.traits.element.fields.family.initial;
    }

    /** Core folio 100: an armour's Rad score is deducted from every dose. */
    get radiationProtection() {
        let rads = 0;
        for (const item of this.parent.items) {
            if ((item.type === "armor") && (item.system.equipped === true)) {
                rads += Math.max(0, item.system.radiations || 0);
            }
        }
        return rads;
    }

    /** The Radiation Effects row a number of rads falls in. @returns {object} */
    static radiationBand(rads) {
        const total = Math.max(0, Math.trunc(rads) || 0);
        return MGT2.RadiationEffects.find(row => total >= row.min) ?? MGT2.RadiationEffects.at(-1);
    }

    /** Core folio 81's permanent END column, for the types that keep `health.radiations`. */
    prepareRadiationLoss() {
        // With the rule off nothing is drawn or applied; `health.radiations` is stored and untouched.
        if ( !Rules.on("radiation") ) return;
        this.characteristics.endurance.auto += this.constructor.radiationBand(this.health.radiations).endurance;
    }

    /** Core folio 81: the one sink a dose passes through on a type that keeps `health.radiations`. */
    async takeDose(rads) {
        if ( !Rules.on("radiation") ) return null;
        const dose = Math.max(0, Math.trunc(rads) || 0);
        if (dose === 0) return null;
        const band = this.constructor.radiationBand;
        const before = band(this.health.radiations);
        const total = this.health.radiations + dose;
        const immediate = band(dose);
        // Nausea lasts "until medical treatment received", which no reading of the rads can tell.
        const states = immediate.state ? { [immediate.state]: true } : {};
        await this.parent.update({ system: { states, health: { radiations: total } } });
        return { dose, total, immediate, before, after: band(total) };
    }

    /** Core p.77: a melee attack adds the attacker's own STR DM to its damage. */
    get meleeDamageDM() {
        return this.characteristics.strength?.dm ?? 0;
    }

    /** CSC folio 137: the PSI DM a psi weapon adds, read off current PSI; null where PSI is not shown or is lost. */
    get psiDamageDM() {
        if ( !this.isCharacteristicShown("psionic") || (this.states?.psiLost === true) ) return null;
        return this.characteristics.psionic?.dm ?? 0;
    }

    /** Every healing rate on Core p.83 is measured in the patient's own END DM. */
    get enduranceDM() {
        return this.characteristics.endurance?.dm ?? 0;
    }

    /** Every accumulator the actor carries, the general check first. @type {object[]} */
    get modifierAccumulators() {
        return [this.modifiers.check, this.modifiers.initiative,
            ...Object.values(this.modifiers.skills)];
    }

    /** Core p.77: unconscious once a link past the first (END's) is emptied, dead once the whole chain is. */
    get damageStates() {
        return this.damageStatesFor(this.characteristics);
    }

    /** Core p.84-85 on one pool: unconscious at a tenth of it or less, dead at none left. */
    static hitsLadder(max, wound) {
        return { unconscious: wound >= (0.9 * max), dead: wound >= max };
    }

    /** The same rule read against a projection, so the damage dialog can state what a hit would cause. */
    damageStatesFor(characteristics) {
        // The Hits rule reads the lethal wound: Stun alone never kills a person.
        if (this.hitsInForce) {
            const hits = characteristics.hits;
            return ActorBaseData.hitsLadder(hits.max, hits.damage - this.stun);
        }
        // A link with no score has no pool to empty, so a blank sheet is not a corpse.
        const chain = this.damageChain.filter(key => characteristics[key].max > 0);
        if (chain.length === 0) return { unconscious: false, dead: false };
        const emptied = key => characteristics[key].value <= 0;
        return {
            unconscious: chain.slice(1).some(emptied),
            dead: chain.every(emptied)
        };
    }

    /** Which of `damageStates` the damage dialog names, and this type's word for each. */
    get damageStateLabels() {
        return { unconscious: "MGT2.Actor.Unconscious", dead: "MGT2.Actor.Dead" };
    }

    /** Core p.84 under the Hits rule: Stun incapacitates at half the pool, rounded down (Core p.6). */
    get stunIncapacitated() {
        return this.hitsInForce && (this.stun >= Math.floor(this.characteristics.hits.max / 2));
    }

    /**
     * The points `amount` would push past the first link while more than one link could still take
     * them — the moment Core folio 77 hands the choice to the target.
     */
    overflowChoice(amount) {
        const chain = this.damageChain;
        if (chain.length < 2) return null;

        const first = this.characteristics[chain[0]];
        const taken = Math.max(0, first.max - first.damage);
        const remaining = amount - taken;
        if (remaining <= 0) return null;

        const choices = chain.slice(1).filter(key => this.characteristics[key].value > 0);
        if (choices.length < 2) return null;
        return { filled: chain[0], taken, remaining, choices };
    }

    /** Both sinks are filled by derivations and by Active Effects, never by the stored document. */
    prepareBaseData() {
        for (const c of Object.values(this.characteristics)) {
            c.auto = 0;
            c.effect = 0;
        }
        this.#declareSkillModifiers();
        this.#declareTraits();
        for (const modifier of this.modifierAccumulators) {
            modifier.auto = 0;
            modifier.effect = 0;
        }
        // Core p.85, Aliens 4 p.224: Fast and Slow Metabolism are a DM to every Initiative roll.
        this.modifiers.initiative.auto = MGT2Helper.traitScore(this.traits, "fast-metabolism")
            - Math.abs(MGT2Helper.traitScore(this.traits, "slow-metabolism")) + this.speciesTraitDM("initiative")
            + this.gearInitiativeDM();
    }

    gearInitiativeDM() {
        let dm = 0;
        for (const item of this.parent?.items ?? []) {
            if (!ActorBaseData.#gearInUse(item)) continue;
            for (const row of item.system.rollModifiers ?? []) {
                if ((row.target === "initiative") && !row.condition && Number.isFinite(row.dm)) dm += row.dm;
            }
        }
        return dm;
    }

    /** The species trait DM rows this actor answers for: a DM to give, and the sex matched. */
    get speciesTraitRows() {
        const sex = MGT2Helper.skillSlug(this.personal?.sex);
        const rows = [];
        for (const item of this.speciesItems) {
            for (const [index, row] of (item.system.traitModifiers ?? []).entries()) {
                if (!Number.isFinite(row.dm) || (row.dm === 0)) continue;
                if (row.sex && (MGT2Helper.skillSlug(row.sex) !== sex)) continue;
                rows.push({ item, index, row });
            }
        }
        return rows;
    }

    /** What the unconditional rows give a standing figure, `initiative` or `protection`. */
    speciesTraitDM(target) {
        return this.speciesTraitRows.reduce((sum, { row }) =>
            (((row.target === target) && !row.condition) ? sum + row.dm : sum), 0);
    }

    /** Sliced and not pushed: `prepareData` may run over a model that was not re-initialised. */
    #declareTraits() {
        this.ownTraits = this.traits.slice(0, this._source.traits.length);
        this.speciesTraits = this.speciesItems.flatMap(item => item.system.traits ?? []);
        this.traits = this.speciesTraits.length
            ? [...this.ownTraits, ...this.speciesTraits] : this.ownTraits;
    }

    /** ⚠ Per skill carried and per skill an effect names: an add onto an undeclared key is dropped. */
    #declareSkillModifiers() {
        const slugs = [];
        for (const item of this.parent?.items ?? []) {
            if ((item.type !== "talent") || (item.system.subType !== "skill")) continue;
            slugs.push(MGT2Helper.skillKey(item.name));
        }
        for (const effect of this.parent?.allApplicableEffects() ?? []) {
            for (const change of effect.system?.changes ?? []) {
                const slug = SKILL_EFFECT_PATH.exec(change.key ?? "")?.[1];
                if (slug && MGT2Helper.isSkillSlug(slug)) slugs.push(slug);
            }
        }
        for (const slug of slugs) {
            if (!slug || (slug in this.modifiers.skills)) continue;
            this.modifiers.skills[slug] = { custom: 0, auto: 0, effect: 0, dm: 0 };
        }
    }

    /** Total each accumulator. */
    sumModifiers() {
        for (const modifier of this.modifierAccumulators) {
            modifier.dm = modifier.custom + modifier.auto + modifier.effect;
        }
    }

    /** The last chance to add to `auto` before `max` reads it. */
    prepareCharacteristicAuto() {}

    /** @inheritDoc */
    prepareDerivedData() {
        this.prepareCharacteristicAuto();
        this.#prepareWornBoosts();
        for (const [key, c] of Object.entries(this.characteristics)) {
            c.max = Math.max(0, c.base + c.auto + c.effect);
            c.value = Math.max(0, c.max - c.damage);
            // Core p.102: damage reads `value`, every other purpose the armour-enhanced score.
            const boost = this.armourBoosts[key];
            c.enhanced = boost ? Math.max(0, c.value + boost.bonus, boost.minimum ?? 0) : c.value;
            // Meaningless on a pure damage track, but one array lookup is cheaper than a branch here.
            c.dm = ActorBaseData.getModifier(c.enhanced);
        }

        const life = { value: 0, max: 0, damage: 0 };
        for (const key of this.damageChain) {
            const c = this.characteristics[key];
            life.value += c.value;
            life.max += c.max;
            life.damage += c.damage;
        }
        this.life = life;

        // Stun drains one link only, so a heal that emptied that link healed the stun with it.
        this.stun = Math.min(this.stun, this.characteristics[this.stunLink]?.damage ?? 0);
        // Companion p.94: a Gigantic creature is treated as Spacecraft scale for dealing and taking
        // damage — which is what makes a Traveller shooting a starship divide by ten with no
        // branch.
        this.scale = MGT2Helper.hasTrait(this.traits, "gigantic")
            ? "spacecraft" : this.constructor.SCALE;
        // Companion p.93-94: which reading of an attack lands is the defender's own property.
        this.damageResponse = resolveDamageResponse(key => MGT2Helper.hasTrait(this.traits, key));

        const states = this.damageStates;
        // Companion p.50: the knockout outlives the blow that wrote it and expires when END refills,
        // which is what keeps it out of the chain's own reading.
        if (this.states?.knockedOut && Rules.on("knockoutBlow") && !this.hitsInForce
            && (this.characteristics[this.stunLink]?.value <= 0)) {
            states.unconscious = true;
        }
        // Core p.83: an END check restores consciousness without healing, which the chain cannot answer.
        if (states.unconscious && (life.damage <= (this.states?.consciousWound ?? -1))) {
            states.unconscious = false;
        }
        Object.assign(this.states ??= {}, states);

        // Before the initiative below, the first derivation to read a `dm`: `dm` is stored, so
        // totalling after the read leaves it one prepare behind and settles on its own.
        this.sumModifiers();
        const initiative = this.config.initiative;
        this.initiative = (this.characteristics[initiative.characteristic]?.dm ?? initiative.flat ?? 0)
            + this.modifiers.initiative.dm;
        this.traitMap = buildTraitMap(this.traits);
    }

    /** Worn armour's STR and DEX, summed per key with its highest minimum, and the carrying multiplier. */
    #prepareWornBoosts() {
        const boosts = {};
        let carrying = 1;
        for (const item of this.parent?.items ?? []) {
            if ((item.type !== "armor") || (item.system.equipped !== true)) continue;
            carrying = Math.max(carrying, item.system.carrying);
            for (const [key, { bonus, minimum }] of Object.entries(item.system.boosts)) {
                if (!bonus && (minimum === null)) continue;
                const boost = boosts[key] ??= { bonus: 0, minimum: null, armour: [] };
                boost.bonus += bonus;
                if (minimum !== null) boost.minimum = Math.max(boost.minimum ?? 0, minimum);
                boost.armour.push(item.name);
            }
        }
        this.armourBoosts = boosts;
        this.encumbranceMultiplier = carrying;
    }

    /** Protection: what is worn, plus what a trait or a species row grants. */
    prepareArmor() {
        let armor = MGT2Helper.traitScore(this.traits, "armour") + this.speciesTraitDM("protection");
        const psi = this.characteristics.psionic?.value ?? 0;
        const outranked = this.augmentIssues.protection;
        for (const item of this.parent.items) {
            if ((item.type === "armor") && (item.system.equipped === true) && !isNaN(item.system.protection)) {
                armor += (+item.system.protection || 0) + item.system.psionicProtection(psi);
            }
            // CSC p.54: subdermal armour stacks with other protection but not with other subdermal
            // armour, and `equipped` is the fitted gate rather than a worn one.
            if (ActorBaseData.#isFittedAugment(item) && !outranked.includes(item.id)) {
                armor += (+item.system.augment?.protection || 0);
            }
        }
        this.inventory.armor = armor;
    }

    /** Mass of one item, quantity included; the rule lives on the item, for the loose-container case. */
    itemWeight(item) {
        return item.getTotalWeight();
    }

    prepareWeight() {
        let onHand = 0;
        for (const item of this.parent.items) {
            if (item.system.container?.id || item.fittedHost) continue;   // counted through its container or weapon
            // A container is only carried when it is on the traveller rather than left somewhere.
            if (item.type === "container") {
                if (item.system.onHand === true) onHand += item.getTotalWeight();
                continue;
            }
            onHand += MGT2Helper.roundWeight(this.itemWeight(item));
        }
        this.inventory.weight = MGT2Helper.roundWeight(onHand);
    }

    prepareEncumbrance() {
        const links = this.constructor.ENCUMBRANCE_LINKS;
        // No links is a sub-type the rule does not reach; false rather than absent clears the icon.
        if (!links.length) {
            this.states.encumbrance = false;
            return;
        }
        // CSC folio 38 carries on the enhanced scores; folios 36 and 40 multiply the whole limit.
        const normal = (this.encumbranceMultiplier ?? 1) * links
            .reduce((sum, key) => sum + (this.characteristics[key]?.enhanced ?? 0), this.encumbranceSkillBonus);
        this.inventory.encumbrance = { normal, heavy: normal * 2 };
        // Gating the flag is what keeps the DM-2 below, the header tick and the token icon together.
        this.states.encumbrance = Rules.on("encumbrance") && (this.inventory.weight > normal);
    }

    /** Total levels of skills flagged as reducing encumbrance. */
    get encumbranceSkillBonus() {
        return this.parent.items
            .filter(i => i.type === "talent" && i.system.subType === "skill" && i.system.skill.reduceEncumbrance === true)
            .reduce((sum, i) => sum + i.system.level, 0);
    }

    /** The states that stand on a check whatever it is of, in the order the prompt lists them. */
    static CHECK_STATES = Object.freeze([
        // Core folio 80: DM-2 to ALL checks until they rest, which is why this names no characteristic.
        { state: "fatigue", key: "fatigue", label: "MGT2.Actor.Fatigue", dm: -2 },
        // Core folio 81's Nausea, the same shape and the same reason.
        { state: "nausea", key: "nausea", label: "MGT2.Radiation.Nausea", dm: -1 },
        // Core folio 98 is narrower: "DM-2 on all physical actions".
        { state: "encumbrance", key: "encumbrance", label: "MGT2.Actor.Encumbrance", dm: -2,
            characteristics: MGT2.PhysicalCharacteristics },
        // Companion folio 80, the same narrowing: "sufficiently impaired to suffer DM-2 on any
        // physical actions".
        { state: "starving", key: "starving", label: "MGT2.Actor.Starving", dm: -2, rule: "starvation",
            characteristics: MGT2.PhysicalCharacteristics }
    ]);

    /**
     * The standing DMs a check carries before anything situational, each named beside the accumulator
     * it feeds so the roll prompt can print and waive them; a skill row no Item answers is never summed.
     * @param {object[]} [extra]   The sub-type's own sources, appended after the shared ones
     */
    prepareCheckModifiers(extra = []) {
        const sources = [
            ...this.stateCheckModifiers(),
            ...this.armorSkillModifiers(),
            ...this.gearModifiers(),
            ...this.expertModifiers(),
            ...this.speciesTraitModifiers(),
            ...this.skillAccumulatorModifiers(),
            ...this.scopedEffectModifiers(),
            ...extra
        ];
        this.modifiers.check.auto = sources.reduce((sum, source) =>
            ((source.skills?.length === 0) ? sum : sum + source.dm), 0);
        this.modifiers.check.sources = sources;
        this.sumModifiers();
    }

    /** @protected */
    stateCheckModifiers() {
        const sources = [];
        for (const { state, rule, ...source } of this.constructor.CHECK_STATES) {
            if (rule && !Rules.on(rule)) continue;
            if (this.states?.[state] === true) sources.push({ ...source });
        }
        return sources;
    }

    /**
     * Core p.100: armour with a required skill costs DM-1 per level the wearer is short, and a flat
     * DM-3 to a wearer with no such skill at all. The best row held decides.
     */
    armorSkillModifiers() {
        const sources = [];
        for (const item of this.parent.items) {
            if ((item.type !== "armor") || (item.system.equipped !== true)) continue;
            const rows = (item.system.requireSkills ?? []).map(row => ({ name: row.name?.trim(),
                level: Math.max(0, Math.trunc(row.level) || 0) })).filter(row => row.name);
            if (!rows.length) continue;

            let best = null;
            for (const row of rows) {
                const held = this.skillLevel(row.name);
                if (held === null) continue;
                const dm = -Math.max(0, row.level - held);
                if (!best || (dm > best.dm)) best = { row, dm };
            }
            // CSC folio 114: on the VDO suit, the missing levels add to the unskilled DM-3.
            const dm = best?.dm ?? (-3 - (item.system.stacksUnskilled ? Math.min(...rows.map(row => row.level)) : 0));
            if (dm === 0) continue;
            // Hyphenated, never dotted: the prompt names a form control after this key.
            sources.push({ key: `armor-${item.id}`, label: "MGT2.Actor.ArmorSkill", dm,
                params: { armor: item.name, skill: MGT2Helper.skillLabel((best?.row ?? rows[0]).name) } });
        }
        return sources;
    }

    /** The rows of the equipment in use, one source each; an augment's skill rows under CSC folio 61's limits. */
    gearModifiers() {
        const outranked = new Set(this.augmentIssues.skillRows);
        return this.parent.items.filter(item => ActorBaseData.#gearInUse(item))
            .flatMap(item => this.gearSources(item, outranked));
    }

    /** A roll made from an Item brings its own rows though it is not in use; an augment works only fitted. */
    itemRollSources(item) {
        if ((item?.type !== "equipment") || ["augment", "accessory"].includes(item.system.subType)) return [];
        return this.gearSources(item).filter(source => !source.initiative);
    }

    /**
     * One check source per row of an Item, in use or not; Core p.107, an augment's skill must be held.
     * @param {Set<string>} [outranked]   `<itemId>/<skill group>` an augment loses to CSC folio 61
     */
    gearSources(item, outranked = new Set()) {
        const held = this.parent.items.filter(skill => (skill.type === "talent") && (skill.system.subType === "skill"));
        const augment = item.system.subType === "augment";
        const sources = [];
        for (const [index, row] of (item.system.rollModifiers ?? []).entries()) {
            if (!Number.isFinite(row.dm) || (row.dm === 0) || ((row.target === "initiative") && !row.condition)) continue;
            // Hyphenated, never dotted: the prompt names a form control after this key.
            const source = { key: `gear-${item.id}-${index}`, dm: row.dm, label: "MGT2.RollPrompt.GearDM",
                params: { item: item.name, detail: row.condition }, hint: "MGT2.RollPrompt.GearHint" };
            if (row.condition) {
                Object.assign(source, { skills: [], hint: "MGT2.RollPrompt.GearOffered",
                    initiative: row.target === "initiative" });
            } else if (row.target === "skills") {
                const names = augment ? row.skills.filter(name => (this.skillLevel(name) !== null)
                    && !outranked.has(`${item.id}/${ActorBaseData.#skillGroup(name)}`)) : row.skills;
                if (!names.length) continue;
                Object.assign(source, { skills: ActorBaseData.#rowSkills(held, names),
                    skillSlugs: names.map(name => MGT2Helper.skillKey(name)) }, augment
                    ? { label: "MGT2.Actor.AugmentSkill", params: { augment: item.name, skill: names.join(", ") }, hint: "" }
                    : { params: { item: item.name, detail: names.join(", ") } });
            } else if (row.target === "characteristic") {
                if (!row.characteristic) continue;
                Object.assign(source, { characteristics: [row.characteristic], params: { item: item.name,
                    detail: game.i18n.localize(MGT2.Characteristics[row.characteristic] ?? row.characteristic) } });
            } else Object.assign(source, { label: item.name, params: undefined, hint: "MGT2.RollPrompt.GearAll" });
            sources.push(source);
        }
        return sources;
    }

    /** CSC folio 70: an Expert package gives a holder of its skill DM+1, on INT and EDU checks up to its ceiling. */
    expertModifiers() {
        const held = this.parent.items.filter(item => (item.type === "talent") && (item.system.subType === "skill"));
        return (this.expertSkills ?? []).filter(entry => entry.held).map(entry => ({ key: `expert-${entry.slug}`,
            label: "MGT2.RollPrompt.ExpertDM", params: { program: entry.program, skill: entry.skill },
            dm: MGT2.ExpertSoftware.dm, skills: ActorBaseData.#rowSkills(held, [entry.skill]), skillSlugs: [entry.slug],
            characteristics: entry.characteristics, ceiling: entry.ceiling, hint: "MGT2.RollPrompt.ExpertHint" }));
    }

    /** Core p.53-54: a species row's DM, ticked on the skills it names and only offered under a condition. */
    speciesTraitModifiers() {
        const held = this.parent.items.filter(item => (item.type === "talent") && (item.system.subType === "skill"));
        const sources = [];
        for (const { item, index, row } of this.speciesTraitRows) {
            if ((row.target === "protection") || ((row.target === "initiative") && !row.condition)) continue;
            const trait = ActorBaseData.#traitRowLabel(item, row);
            const source = { key: `species-${item.id}-${index}`, dm: row.dm, label: trait,
                hint: "MGT2.RollPrompt.SpeciesTraitAll" };
            if (row.condition) {
                Object.assign(source, { label: "MGT2.RollPrompt.SpeciesTrait", skills: [],
                    params: { trait, condition: row.condition }, hint: "MGT2.RollPrompt.SpeciesTraitOffered",
                    initiative: row.target === "initiative" });
            } else if (row.target === "skills") {
                Object.assign(source, { skills: ActorBaseData.#rowSkills(held, row.skills),
                    skillSlugs: row.skills.map(name => MGT2Helper.skillKey(name)),
                    hint: "MGT2.RollPrompt.SpeciesTraitHint" }, row.skills.length
                    ? { label: "MGT2.RollPrompt.SpeciesTrait", params: { trait, condition: row.skills.join(", ") } } : {});
            }
            sources.push(source);
        }
        return sources;
    }

    /** The prompt entries a row's skill names answer to, folio 58's fallback for a speciality none holds. */
    static #rowSkills(held, names) {
        const ids = new Set(held.filter(skill => names.some(named => MGT2Helper.matchesSkillItem(skill, named)))
            .map(skill => skill.id));
        for (const entry of MGT2Helper.otherSpecialities(held)) {
            if (names.some(named => MGT2Helper.matchesSkill(entry.term, named))) ids.add(entry._id);
        }
        for (const named of names) {
            if (held.some(skill => MGT2Helper.matchesSkillItem(skill, named))) continue;
            const fallback = MGT2Helper.skillFallback(held, named);
            if (fallback) ids.add(fallback._id);
        }
        return [...ids];
    }

    /** A row's trait as the species Item names it, or the Item's own name for a row naming none. */
    static #traitRowLabel(item, row) {
        const entry = item.system.traits.find(trait => (trait.key === row.trait)
            || ((trait.key === CUSTOM_KEY) && (trait.note === row.trait)));
        return (entry ? traitLabel(entry) : traitLabel({ family: "species", key: row.trait })) || item.name;
    }

    /** A standing DM on a skill and its specialities, from `modifiers.skills.<slug>`; it follows the skill row. */
    skillAccumulatorModifiers() {
        const sources = [];
        const held = this.parent.items
            .filter(item => (item.type === "talent") && (item.system.subType === "skill"));
        // A stored key may be a held Item's name slug, `pilote` for Pilote: it joins that Item's identity.
        const legacy = new Map(held.map(item => [MGT2Helper.skillSlug(item.name), MGT2Helper.skillKey(item.name)]));
        const totals = new Map();
        for (const [stored, modifier] of Object.entries(this.modifiers.skills)) {
            const dm = modifier.custom + modifier.auto + modifier.effect;
            if (!Number.isFinite(dm) || (dm === 0)) continue;
            const slug = legacy.get(stored) ?? MGT2Helper.skillKey(stored);
            totals.set(slug, (totals.get(slug) ?? 0) + dm);
        }
        for (const [slug, dm] of totals) {
            if (dm === 0) continue;
            const items = held.filter(item => MGT2Helper.isSkillOrSpecialityOf(item.name, slug));
            const others = MGT2Helper.otherSpecialities(held)
                .filter(entry => MGT2Helper.isSkillOrSpecialityOf(entry.term, slug));
            const found = items.find(item => MGT2Helper.skillKey(item.name) === slug);
            const name = found ? MGT2Helper.skillLabel(found.name) : slug.replaceAll("-", " ").titleCase();
            sources.push({ key: `skill-${slug}`, label: "MGT2.Actor.SkillDM", dm, skillSlug: slug,
                params: { skill: name },
                skills: [...items.map(item => item.id), ...others.map(entry => entry._id)] });
        }
        return sources;
    }

    /** Fitted, not carried: Core p.106 improves nobody through a bag. */
    static #isFittedAugment(item) {
        return (item.type === "equipment") && (item.system.subType === "augment")
            && (item.system.equipped === true);
    }

    /** Equipped, out of every bag, and not an accessory, whose DMs are its weapon's. */
    static #gearInUse(item) {
        return (item.type === "equipment") && (item.system.subType !== "accessory")
            && (item.system.equipped === true) && !item.system.container?.id;
    }

    static #skillGroup(name) {
        return MGT2Helper.skillKey(MGT2Helper.skillParent(name) ?? name);
    }

    /** CSC p.53, p.54, p.61: the fitted augments another one outranks, by skill, by subdermal armour, by characteristic. */
    get augmentIssues() {
        const fitted = this.parent.items.filter(item => ActorBaseData.#isFittedAugment(item));
        // CSC p.61: one augmentation per skill and three skills at once, counted on unconditional skill rows.
        const skills = ActorBaseData.#outranked(fitted.flatMap(item => ActorBaseData.#augmentSkills(item)),
            entry => entry.group, entry => entry.dm);
        const skillRows = [...skills.outranked, ...skills.kept.slice(3)];
        const skill = [...new Set(skillRows.map(key => key.split("/")[0]))];
        const protection = ActorBaseData.#outranked(fitted,
            item => ((+item.system.augment.protection || 0) ? "subdermal" : null),
            item => +item.system.augment.protection || 0).outranked;
        // CSC p.53 limits an augmentation of STR, DEX or END alone; one raising several stacks beside it.
        const characteristic = ActorBaseData.#outranked(fitted, item => {
            const rows = ActorBaseData.#augmentRows(item);
            return ((rows.length === 1) && MGT2.PhysicalCharacteristics.includes(rows[0].characteristic))
                ? rows[0].characteristic : null;
        }, item => ActorBaseData.#augmentRows(item)[0].value).outranked;
        return { skill, skillRows, protection, characteristic,
            any: (skill.length + protection.length + characteristic.length) > 0 };
    }

    /** One augmentation per skill an unconditional row names, at the stronger DM where two rows name it. */
    static #augmentSkills(item) {
        const groups = new Map();
        for (const row of item.system.rollModifiers ?? []) {
            if ((row.target !== "skills") || row.condition || !Number.isFinite(row.dm) || (row.dm === 0)) continue;
            for (const name of row.skills) {
                const group = ActorBaseData.#skillGroup(name);
                if (group) groups.set(group, Math.max(groups.get(group) ?? -Infinity, row.dm));
            }
        }
        return [...groups].map(([group, dm]) => ({ id: `${item.id}/${group}`, group, dm }));
    }

    /** Groups items by `key`, null being no group: each group keeps its strongest, the first listed on a tie. */
    static #outranked(items, key, strength) {
        const kept = new Map();
        const outranked = [];
        for (const item of items) {
            const group = key(item);
            if (group === null) continue;
            const held = kept.get(group);
            if (!held) kept.set(group, item);
            else if (strength(item) > strength(held)) {
                outranked.push(held.id);
                kept.set(group, item);
            } else outranked.push(item.id);
        }
        return { kept: [...kept.values()].map(item => item.id), outranked };
    }

    static #augmentRows(item) {
        return (item.system.augment.modifiers ?? [])
            .filter(row => row.characteristic && Number.isFinite(row.value) && (row.value !== 0));
    }

    /** The gravity band this actor is standing in, from the region effect that put it there. */
    get gravityBand() {
        for (const effect of this.parent.allApplicableEffects()) {
            const band = effect.active ? effect.flags?.mgt2?.region?.band : null;
            if (band) return band;
        }
        return null;
    }

    /** Core p.80-81: a low-gravity band is DM−1 to the PHYSICAL checks alone. */
    scopedEffectModifiers() {
        const sources = [];
        for (const effect of this.parent.allApplicableEffects()) {
            if (!effect.active || (effect.flags?.mgt2?.region?.physicalOnly !== true)) continue;
            // Only an additive change can be attributed: an override says what the sink IS.
            const dm = (effect.system.changes ?? []).reduce((sum, change) =>
                ((change.key === CHECK_EFFECT_PATH) && (change.type === "add"))
                    ? sum + (Number(change.value) || 0) : sum, 0);
            if (dm === 0) continue;

            this.modifiers.check.effect -= dm;
            // Hyphenated, never dotted: the prompt names a form control after this key.
            sources.push({ key: `effect-${effect.id}`, label: effect.name, dm,
                characteristics: MGT2.PhysicalCharacteristics });
        }
        return sources;
    }

    /** The best level in a named skill, or null when the actor does not have that skill at all. */
    skillLevel(name) {
        return MGT2Helper.skillLevel(this.parent.items, name);
    }

    /**
     * Take a wound through the pipeline and write it.
     * @param {number} [options.multiple]   The firing mount's damage multiple (HG p.29)
     * @returns {Promise<{wound: number, rounds: number}|undefined>}   `rounds` is Stun's incapacitation
     */
    async applyDamage(amount, options = {}) {
        amount = Number(amount);
        if (!amount || isNaN(amount)) return;
        if (this.damageChain.length === 0) return;

        if (amount < 0) {
            const data = this.#healed(-amount);
            if (foundry.utils.isEmpty(data)) return;
            await this.parent.update({ system: { characteristics: data } });
            return { wound: 0, rounds: 0 };
        }

        const wound = options.raw ? amount : this.reduceDamage(amount, options);
        if (wound <= 0) return { wound: 0, rounds: 0 };

        // Core p.79: Stun only ever drains END, and the excess becomes rounds of incapacitation.
        if (options.stun) {
            const key = this.stunLink;
            const c = this.characteristics[key];
            const taken = Math.min(wound, c.value);
            if (taken > 0) {
                await this.parent.update({
                    system: { stun: this.stun + taken, characteristics: { [key]: { damage: c.damage + taken } } }
                });
            }
            return { wound: taken, rounds: wound - taken };
        }

        const data = this.#wounded(wound, options.overflow);
        if (foundry.utils.isEmpty(data)) return { wound, rounds: 0 };
        // Companion p.50: END taken from its STARTING value to 0 by one attack, which is a fact
        // about the blow and cannot be read back off the wound afterwards.
        const link = this.characteristics[this.stunLink];
        const knocked = ("knockedOut" in (this.states ?? {})) && Rules.on("knockoutBlow") && !this.hitsInForce
            && link && !link.damage && (wound >= link.max);
        const system = knocked
            ? { characteristics: data, states: { knockedOut: true } } : { characteristics: data };
        await this.parent.update({ system });
        return { wound, rounds: 0 };
    }

    /**
     * Which reading of an attack this actor's traits select.
     * @returns {string}   `full` · `reduced` · `minimum` · `immune`
     */
    damageTransform(damageType = []) {
        const response = this.damageResponse;
        const excepted = Array.from(damageType ?? []).some(type => response.exceptions.includes(type));
        return excepted ? "full" : response.transform;
    }

    /**
     * Stages 2, 4 and 5 of the pipeline: scale, Protection, then the floor an Effect 6+ attack
     * cannot fall below.
     */
    reduceDamage(amount, options = {}) {
        // Companion p.93: an immune defender is not a reduction the Effect-6 floor can beat — the
        // attack does not land at all — so this short-circuits every stage below.
        if (this.damageTransform(options.damageType) === "immune") return 0;

        // Core p.167: the ratio applies to the damage total, after Effect and Destructive and
        // before the armour deduction.
        const weaponScale = options.scale ?? this.scale;
        const from = MGT2.Scales[weaponScale]?.ratio ?? 1;
        const to = MGT2.Scales[this.scale]?.ratio ?? 1;
        let wound = (from === to) ? amount : Math.floor(amount * from / to);

        // FC p.7: Lo-Pen X multiplies the Protection met. There is no Lo-Pen 1, so below 2 is no trait.
        const loPen = Math.max(1, options.loPen ?? 1);
        // Core p.79: a Spacecraft target ignores AP unless the firing weapon is Spacecraft too.
        const pierced = (this.scale === "spacecraft") && (weaponScale !== "spacecraft")
            ? 0 : Math.max(0, options.ap ?? 0);

        // Core p.77: Protection is subtracted; the AP trait ignores that much of it.
        wound -= Math.max(0, this.protectionAgainst(options) * loPen - pierced);
        // Companion p.50: the END DM comes off every attack, and a negative one is added instead.
        if (Rules.on("naturalResilience")) wound -= this.enduranceDM;

        // HG p.29: a bay, barbette or spinal mount multiplies AFTER the armour deduction, so it
        // cannot be folded into the attack's dice.
        const multiple = Math.max(1, options.multiple ?? 1);
        if (wound > 0) wound *= multiple;

        // Core p.77: an attack with Effect 6+ always inflicts at least one point.
        const floor = this.constructor.EFFECT_FLOOR && ((options.effect ?? 0) >= 6) ? 1 : 0;
        return Math.max(floor, wound);
    }

    /** What `applyDamage` would make of an attack, written nowhere: `{kind, value, rounds}`. */
    previewDamage(amount, options = {}) {
        if (this.damageTransform(options.damageType) === "immune") return { kind: "immune", value: 0 };
        const wound = this.reduceDamage(amount, options);
        if (!options.stun) return { kind: "wound", value: wound };
        const taken = Math.min(wound, this.characteristics[this.stunLink]?.value ?? 0);
        return { kind: "stun", value: taken, rounds: wound - taken };
    }

    /**
     * Core folio 229: activating a power spends PSI, and any excess below zero "are applied as
     * damage".
     * @returns {Promise<{points: number, spent: number, damage: number, left: number}|null>}
     */
    async spendPsi(points) {
        const psi = this.characteristics.psionic;
        const total = Math.max(0, Math.trunc(points) || 0);
        if (!psi || (total === 0)) return null;

        // Every figure is read before the first write: an update re-prepares the model in place.
        const spent = Math.min(total, psi.value);
        const result = { points: total, spent, damage: total - spent, left: psi.value - spent };
        if (spent > 0) {
            await this.parent.update({ "system.characteristics.psionic.damage": psi.damage + spent });
        }
        // Through the parent, not `this`: an update replaces `actor.system` with a fresh instance.
        if (result.damage > 0) await this.parent.system.applyDamage(result.damage, { raw: true });
        return result;
    }

    /** Put the hazards an attack carried onto whoever it hit. */
    async applyHazards(entries, sourceName) {
        const items = hazardTraits(entries).map(entry => buildHazardItem(entry, sourceName));
        if (items.length === 0) return [];
        return this.parent.createEmbeddedDocuments("Item", items);
    }

    /**
     * Core folio 228: one point an hour, "beginning three hours after the Traveller last used a
     * psionic talent" — the delay pushes the rate rather than granting the first point, so the
     * first lands on the fourth hour.
     */
    static psiRecovered(hours) {
        return Math.max(0, (Math.trunc(hours) || 0) - PSI_RECOVERY_DELAY);
    }

    /**
     * Give the reserve back what those hours are worth.
     * @returns {Promise<{recovered: number, left: number}|null>}   Null when nothing was spent
     */
    async restPsi(hours) {
        const psi = this.characteristics.psionic;
        if ( !psi || (psi.damage <= 0) ) return null;
        const recovered = Math.min(psi.damage, ActorBaseData.psiRecovered(hours));
        if ( recovered > 0 ) {
            await this.parent.update({ "system.characteristics.psionic.damage": psi.damage - recovered });
        }
        return { recovered, left: psi.value + recovered };
    }

    /** Stun is part of its link's damage, so a write that lowers that damage lowers the stored stun with it. */
    async _preUpdate(changes, options, user) {
        if ( (await super._preUpdate(changes, options, user)) === false ) return false;
        const damage = foundry.utils.getProperty(changes, `system.characteristics.${this.stunLink}.damage`);
        if ( !Number.isFinite(damage) ) return;
        const stun = foundry.utils.getProperty(changes, "system.stun") ?? this.parent._source.system.stun ?? 0;
        if ( stun > damage ) foundry.utils.setProperty(changes, "system.stun", Math.max(0, damage));
    }

    /** Core p.79: an hour of rest heals exactly the stun sub-track and zeroes it. */
    async restHour() {
        if (this.stun <= 0) return;
        // Straight off the stun link rather than through the heal path, which walks the chain
        // backwards and would hand back a lethal wound taken after the stunning.
        const key = this.stunLink;
        const c = this.characteristics[key];
        const healed = Math.min(this.stun, c?.damage ?? 0);
        const characteristics = healed > 0 ? { [key]: { damage: c.damage - healed } } : {};
        return this.parent.update({ system: { stun: 0, characteristics } });
    }

    /**
     * Core p.82 divides first aid and surgery "as desired", so the split is an input and never a
     * policy.
     * @returns {Promise<number>}   Points actually restored
     */
    async applyHeal(distribution, extra = {}) {
        const characteristics = {};
        let healed = 0;
        for (const [key, points] of Object.entries(distribution ?? {})) {
            const c = this.characteristics[key];
            const taken = Math.min(Math.max(0, Math.trunc(points) || 0), c?.damage ?? 0);
            if (taken <= 0) continue;
            characteristics[key] = { damage: c.damage - taken };
            healed += taken;
        }
        if ((healed === 0) && foundry.utils.isEmpty(extra)) return 0;
        await this.parent.update({ system: { ...extra, characteristics } });
        return healed;
    }

    /** Core p.83: medical care divides its points evenly among the damaged characteristics. */
    spreadEvenly(points) {
        const distribution = {};
        let pool = Math.max(0, Math.trunc(points) || 0);
        let keys = this.damagedLinks;
        while ((pool > 0) && (keys.length > 0)) {
            const share = Math.max(1, Math.floor(pool / keys.length));
            const next = [];
            for (const key of keys) {
                const room = this.characteristics[key].damage - (distribution[key] ?? 0);
                const taken = Math.min(share, room, pool);
                distribution[key] = (distribution[key] ?? 0) + taken;
                pool -= taken;
                if (room > taken) next.push(key);
            }
            keys = next;
        }
        return distribution;
    }

    /** Chain order, each link filled to its own wound: what "as desired" opens on. */
    fillInOrder(points) {
        const distribution = {};
        let pool = Math.max(0, Math.trunc(points) || 0);
        for (const key of this.damagedLinks) {
            if (pool <= 0) break;
            const taken = Math.min(this.characteristics[key].damage, pool);
            distribution[key] = taken;
            pool -= taken;
        }
        return distribution;
    }

    /** Core p.83: each mental characteristic recovers one point per day, never out of the wound. */
    async healMental() {
        const characteristics = {};
        for (const key of this.constructor.MENTAL_LINKS) {
            const c = this.characteristics[key];
            if (c?.damage > 0) characteristics[key] = { damage: c.damage - 1 };
        }
        const keys = Object.keys(characteristics);
        if (keys.length > 0) await this.parent.update({ system: { characteristics } });
        return keys;
    }

    /** Fill each link up to its own maximum; the last one takes the remainder, uncapped. */
    #wounded(amount, overflow) {
        const chain = this.damageChain;
        // The target's choice only moves a link forward — the chain still says which links exist.
        const order = (overflow && chain.indexOf(overflow) > 0)
            ? [chain[0], overflow, ...chain.slice(1).filter(key => key !== overflow)]
            : chain;

        const data = {};
        let remaining = amount;
        for (const [index, key] of order.entries()) {
            const c = this.characteristics[key];
            const room = (index === order.length - 1) ? remaining : Math.max(0, c.max - c.damage);
            const taken = Math.min(room, remaining);
            if (taken > 0) data[key] = { damage: c.damage + taken };
            remaining -= taken;
            if (remaining <= 0) break;
        }
        return data;
    }

    #healed(amount) {
        const data = {};
        let remaining = amount;
        for (const key of [...this.damageChain].reverse()) {
            const c = this.characteristics[key];
            const healed = Math.min(c.damage, remaining);
            if (healed > 0) data[key] = { damage: c.damage - healed };
            remaining -= healed;
            if (remaining <= 0) break;
        }
        return data;
    }

    static getModifier(value) {
        if (isNaN(value) || value <= 0) return DM_LADDER[0];
        if (value < DM_LADDER.length) return DM_LADDER[Math.floor(value)];
        return 3 + (Rules.on("highCharacteristics") ? Math.floor((value - DM_LADDER.length) / 3) : 0);
    }
}
