import { MGT2 } from "../config.js";
import { MGT2Helper } from "../helper.js";
import { ActorBaseData, createCharacteristicField, withPersonal } from "./actor-base-data.js";
import { Rules } from "../rules.js";
import { migrateTraitArray } from "../traits.js";

const fields = foundry.data.fields;

/** Schema and behaviour of the `character` Actor sub-type. @extends {ActorBaseData} */
export class CharacterData extends ActorBaseData {

    // Core p.77: damage lands on END first and only the excess reaches STR or DEX. `initial` only.
    static DEFAULT_DAMAGE_ORDER = ["endurance", "strength", "dexterity"];

    static STUN_LINK = "endurance";

    static DEFAULT_INITIATIVE = "dexterity";

    // Core p.83 names INT and EDU as the mental characteristics, and PSI as the exception.
    static MENTAL_LINKS = ["intellect", "education"];

    // Sixteen alphanumerics, as `training.programmes` validates, and DETERMINISTIC: a fresh `randomID`
    // would give two clients two keys for one Traveller until the migration persisted one.
    static LEGACY_PROGRAMME = "studyPeriod00000";

    /** The six the core rulebook defines, in the order the UPP prints them. */
    static UPP_ORDER = ["strength", "dexterity", "endurance", "intellect", "education", "social"];

    static defineSchema() {
        const schema = super.defineSchema();
        schema.config.extendFields({
            psionic: new fields.BooleanField({ required: false, initial: true })
        });

        return Object.assign(schema, withPersonal(), {
            biography: new fields.HTMLField({ required: false, blank: true, trim: true, initial: "" }),
            combatSkills: new fields.ArrayField(new fields.StringField({ required: true, blank: false, trim: true }),
                { initial: [] }),

            characteristics: new fields.SchemaField({
                strength: createCharacteristicField(true),
                dexterity: createCharacteristicField(true),
                endurance: createCharacteristicField(true),
                intellect: createCharacteristicField(true),
                education: createCharacteristicField(true),
                social: createCharacteristicField(true),
                // Zero occurrences in the core rulebook, so a new actor does not show them.
                morale: createCharacteristicField(false),
                luck: createCharacteristicField(false),
                sanity: createCharacteristicField(false),
                charm: createCharacteristicField(false),
                psionic: createCharacteristicField(true),
                other: createCharacteristicField(false),
                reputation: createCharacteristicField(false),
                // The world's Hits rule's pool: typed, never derived into.
                hits: createCharacteristicField(false)
            }),

            health: new fields.SchemaField({
                radiations: new fields.NumberField({ required: false, initial: 0, min: 0, integer: true })
            }),
            // One record per endeavour, keyed by a randomID and never indexed: a week is logged at
            // `training.programmes.<id>.weeks`, so two clients moving two programmes cannot
            // collide.
            training: new fields.SchemaField({
                programmes: new fields.TypedObjectField(new fields.SchemaField({
                    // Stored per programme, not read off the world setting: `both` is legal, and a
                    // table that switches mid-campaign must not re-interpret an older log.
                    engine: new fields.StringField({ required: true, blank: false, initial: "core",
                        choices: MGT2.AdvancementEngines }),
                    // `key` is the printed skill name, speciality included, or a characteristic
                    // key.
                    target: new fields.SchemaField({
                        kind: new fields.StringField({ required: true, blank: false, initial: "skill",
                            choices: MGT2.TrainingTargets }),
                        key: new fields.StringField({ required: true, blank: false, trim: true })
                    }),
                    // ONE log, both engines: something happened, it may have involved a check, and
                    // it moved the programme by an amount.
                    log: new fields.ArrayField(new fields.SchemaField({
                        kind: new fields.StringField({ required: true, blank: false, initial: "period",
                            choices: MGT2.TrainingLogKinds }),
                        ok: new fields.BooleanField({ required: false, nullable: true, initial: null }),
                        amount: new fields.NumberField({ required: false, initial: 0, integer: true }),
                        roll: new fields.NumberField({ required: false, nullable: true, initial: null, integer: true }),
                        note: new fields.StringField({
                            required: false, blank: true, trim: true, initial: "" })
                    }), { initial: [] }),
                    // Core only, and the ONLY stored counter in either engine — the rest is log summed.
                    weeks: new fields.NumberField({ required: false, initial: 0, min: 0, max: 8, integer: true }),
                    // The open period's note, promoted into its `period` row when the check closes it.
                    note: new fields.StringField({ required: false, blank: true, trim: true, initial: "" }),
                    // Core p.55 lets ANY physical characteristic buy Athletics 0, so the choice is
                    // stored.
                    characteristic: new fields.StringField({ required: false, blank: true, trim: true,
                        choices: MGT2.Characteristics, initial: "" }),
                    // Companion p.41's comrade: their level caps what may be learned, so it is read
                    // at the roll and never copied here.
                    teacher: new fields.DocumentUUIDField({ required: false, nullable: true, initial: null,
                        type: "Actor" }),
                    closed: new fields.BooleanField({ required: false, initial: false })
                }), { initial: {}, validateKey: key => /^[a-zA-Z0-9]{16}$/.test(key) })
            }),
            finance: new fields.SchemaField({
                pension: new fields.NumberField({ required: true, initial: 0, min: 0, integer: true }),
                // `credits` IS the cash on hand: what mustering out banks into, a medical bill is
                // paid from and a creation event's cash grant raises.
                credits: new fields.NumberField({ required: true, initial: 0, min: 0, integer: true }),
                debt: new fields.NumberField({ required: true, initial: 0, min: 0, integer: true }),
                livingCost: new fields.NumberField({ required: true, initial: 0, min: 0, integer: true }),
                // What THIS Traveller pays towards a hull the crew owns collectively (Core p.155).
                monthlyShipPayments: new fields.NumberField({ required: true, initial: 0, min: 0, integer: true }),
                // Core p.150: MCr1 each, deducted before the mortgage. They exist before any ship does.
                shipShares: new fields.NumberField({ required: true, initial: 0, min: 0, integer: true }),
                // Core p.48: the shares put towards the ship the table keeps, which pay no pension.
                shipSharesCommitted: new fields.NumberField({ required: true, initial: 0, min: 0, integer: true }),
                notes: new fields.StringField({ required: false, blank: true, trim: true, initial: "" })
            }),

            // Ageing, creation injuries and the medical care that undoes them in ONE signed log
            // whose sum derives into `characteristics.<k>.auto`, so `base` holds the scores as
            // first rolled.
            characteristicLog: new fields.ArrayField(new fields.SchemaField({
                source: new fields.StringField({
                    required: false, blank: false, initial: "ageing",
                    choices: MGT2.CharacteristicLossSources }),
                term: new fields.NumberField({ required: false, nullable: true, initial: null, integer: true }),
                age: new fields.NumberField({ required: false, nullable: true, initial: null, integer: true }),
                // What was rolled, kept beside the outcome so a mis-rolled row can be recognised.
                roll: new fields.NumberField({ required: false, nullable: true, initial: null, integer: true }),
                // Signed, keyed by characteristic: −2 is a loss and +1 a point bought back.
                changes: new fields.TypedObjectField(
                    new fields.NumberField({ required: true, nullable: false, integer: true, initial: 0 }),
                    { initial: {}, validateKey: key => key in MGT2.Characteristics }),
                // Cr paid where a source has a price; what the Traveller could not pay becomes debt.
                cost: new fields.NumberField({ required: false, nullable: false, min: 0, integer: true, initial: 0 }),
                note: new fields.StringField({ required: false, blank: true, trim: true, initial: "" }),
                byHand: new fields.BooleanField({ required: false, initial: false })
            }), { initial: [] }),

            // Other Benefits are RIGHTS WITH LIMITS and not objects — "any armour up to Cr10000 and
            // TL12" — and the system has no catalogue, so a benefit is a VOUCHER redeemed against
            // the referee's own library.
            entitlements: new fields.ArrayField(new fields.SchemaField({
                kind: new fields.StringField({
                    required: false, blank: false, initial: "voucher", choices: MGT2.BenefitKinds }),
                // Which `MGT2.Benefits` definition this row came from; blank is the referee's own.
                ref: new fields.StringField({ required: false, blank: true, trim: true, initial: "" }),
                // What the row entitles you to, as the book prints it.
                category: new fields.StringField({ required: false, blank: true, trim: true, initial: "" }),
                // Null where the row prints no ceiling; an improved cybernetic implant exceeds both.
                credits: new fields.NumberField({
                    required: false, nullable: true, initial: null, min: 0, integer: true }),
                tl: new fields.NumberField({
                    required: false, nullable: true, initial: null, min: 0, integer: true }),
                // "Unarmed" on the Personal Vehicle is neither a credit nor a TL ceiling.
                constraint: new fields.StringField({ required: false, blank: true, trim: true, initial: "" }),
                // How a second roll of the same row reads — four printed shapes, not one.
                onRepeat: new fields.StringField({
                    required: false, blank: false, initial: "another", choices: MGT2.BenefitRepeats }),
                count: new fields.NumberField({ required: false, initial: 1, min: 0, integer: true }),
                // Redeemed rather than deleted: a referee auditing a sheet needs the row that paid.
                redeemed: new fields.BooleanField({ required: false, initial: false }),
                item: new fields.StringField({ required: false, blank: true, trim: true, initial: "" }),
                uuid: new fields.StringField({ required: false, blank: true, trim: true, initial: "" }),
                // Given up rather than taken, for one printed rule: only one Traveller may start
                // owning a ship, and each of the others takes Cr25000 a year instead (folio 48).
                surrendered: new fields.BooleanField({ required: false, initial: false }),
                note: new fields.StringField({ required: false, blank: true, trim: true, initial: "" }),
                provenance: new fields.SchemaField({
                    term: new fields.NumberField({
                        required: false, nullable: true, initial: null, min: 0, integer: true }),
                    career: new fields.StringField({ required: false, blank: true, trim: true, initial: "" }),
                    table: new fields.StringField({ required: false, blank: true, trim: true, initial: "" }),
                    note: new fields.StringField({ required: false, blank: true, trim: true, initial: "" })
                })
            }), { initial: [] }),

            // State that outlives a dose and so cannot live on the `drug` Item (Core p.115).
            drugCounters: new fields.ArrayField(new fields.SchemaField({
                drug: new fields.StringField({ required: false, blank: true, trim: true, initial: "" }),
                doses: new fields.NumberField({
                    required: false, nullable: false, min: 0, integer: true, initial: 0 }),
                resetOn: new fields.StringField({
                    required: false, blank: false, initial: "never", choices: MGT2.DoseResets })
            }), { initial: [] }),

            states: new fields.SchemaField({
                fatigue: new fields.BooleanField({ required: false, initial: false }),
                // Core folio 81's 51-150 band.
                nausea: new fields.BooleanField({ required: false, initial: false }),
                // Companion folio 80's second stage, which the referee ticks: the intervals are days.
                starving: new fields.BooleanField({ required: false, initial: false }),
                unconscious: new fields.BooleanField({ required: false, initial: false }),
                // Companion folio 50: written by the blow that emptied END, and inert once it refills.
                knockedOut: new fields.BooleanField({ required: false, initial: false }),
                // The referee's override, kept beside the derived condition below.
                surgeryRequired: new fields.BooleanField({ required: false, initial: false }),
                // Core p.82: first aid applies once, which no reading of the wound can tell you.
                firstAidUsed: new fields.BooleanField({ required: false, initial: false }),
                // Core p.83's cumulative DM+1 per failed END check, and the wound the pass was at.
                reviveFailures: new fields.NumberField({ required: false, nullable: false, initial: 0, min: 0, integer: true }),
                consciousWound: new fields.NumberField({ required: false, nullable: false, initial: -1, integer: true })
            })
        });
    }

    /**
     * Reads the pre-0.2.0 shape several times over: `damages` held three named ranks that could
     * name one characteristic twice, and a characteristic stored its current value plus, on three
     * of the twelve, a maximum — it now stores the score and the wound.
     * @inheritDoc
     */
    static migrateData(source, options) {
        // `personal.traits` moved up to the base model's shared `traits`.
        if (Array.isArray(source.personal?.traits) && (source.traits === undefined)) {
            source.traits = source.personal.traits.map(t => ({ ...t }));
            migrateTraitArray(source.traits, "species");
        }

        // The type test makes the shim a no-op on a payload already carrying the pair, and on the
        // partial updates v14 also runs this over.
        if (typeof source.config?.initiative === "string") {
            source.config.initiative = { characteristic: source.config.initiative, flat: 0 };
        }

        // Guarded on the old subtree being present AND `training` being absent, because v14 runs
        // this over update payloads too: without it, logging a week re-runs the conversion every
        // time.
        if (source.study?.skill && !source.training) {
            const period = MGT2.TrainingPeriodWeeks;
            const total = Math.max(0, Math.trunc(source.study.total) || 0);
            const passed = Math.max(0, Math.trunc(source.study.completed) || 0);
            // Lossy in one direction: the old shape recorded no failures, and weeks past the eighth
            // have nowhere to go.
            const dropped = Math.max(0, total - period);
            source.training = { programmes: { [CharacterData.LEGACY_PROGRAMME]: {
                engine: "core",
                target: { kind: "skill", key: source.study.skill },
                log: Array.from({ length: passed }, () => ({ kind: "period", ok: true, amount: period })),
                weeks: Math.min(total, period),
                note: dropped ? MGT2Helper.plural("MGT2.Training.MigratedWeeks", dropped, { weeks: dropped }) : ""
            } } };
        }

        const damages = source.config?.damages;
        if (damages && !source.config.damageOrder) {
            source.config.damageOrder = [...new Set(
                [damages.rank1, damages.rank2, damages.rank3].filter(k => k && k in MGT2.Characteristics)
            )];
        }

        // ⚠ v14 runs migrateData over update payloads as well as stored documents, and a `-=value`
        // deletion arrives here as an undefined `value` — hence the type test rather than `"value"
        // in c`.
        for (const [key, c] of Object.entries(source.characteristics ?? {})) {
            // The old shape never carried Hits, so a bare `value` there is a stray write and never splits the pool.
            if ((typeof c?.value !== "number") || (key === "hits")) continue;
            const split = ("base" in c) || ("damage" in c);
            // Nine of the twelve never set a maximum, so `max - value` would read INT 8 as a wound of -8.
            c.base ??= Math.max(c.max ?? 0, c.value);
            // Either new key means the split already ran; the `value` beside them is stale until
            // the old keys are dropped, and deriving from it again would undo what has been
            // applied.
            c.damage ??= split ? 0 : c.base - c.value;
            // The stale `value` and `max` are left alone: every prepare overwrites them, and
            // deleting them here strands the source whenever the clean is partial.
        }

        return super.migrateData(source, options);
    }

    /** @inheritDoc */
    get isPerson() {
        return true;
    }

    /** A Traveller's Hits exist only while the world's rule does. @inheritDoc */
    get characteristicKeys() {
        const keys = super.characteristicKeys;
        return this.hitsRuleApplies ? keys : keys.filter(key => key !== "hits");
    }

    /** Core folio 81's cumulative END loss derives from the rad count, the table printing totals. @inheritDoc */
    prepareBaseData() {
        super.prepareBaseData();
        this.prepareRadiationLoss();
    }

    /**
     * A species modifier and the permanent-loss log both move the score and neither may be written
     * to it.
     * @inheritDoc
     */
    prepareCharacteristicAuto() {
        // Replace, not stack: no volume states which, and the corpus says "ADDITIONAL modifiers" on
        // the one occasion it means to add.
        const species = {};
        this.speciesDelta = {};
        this.augmentDelta = {};
        const sex = MGT2Helper.skillSlug(this.personal.sex);
        for ( const item of this.speciesItems ) {
            for ( const modifier of item.system.modifiers ?? [] ) {
                if ( !this.characteristics[modifier.characteristic] ) continue;
                if ( !Number.isFinite(modifier.value) ) continue;
                if ( modifier.sex && (MGT2Helper.skillSlug(modifier.sex) !== sex) ) continue;
                species[modifier.characteristic] = (species[modifier.characteristic] ?? 0) + modifier.value;
            }
        }
        for ( const [key, delta] of Object.entries(species) ) {
            const c = this.characteristics[key];
            // Folio 52: the modifier may pass 15 but cannot take the score under 1, and it is applied
            // as the score is rolled — so the floor binds the species delta, not the radiation loss.
            this.speciesDelta[key] = (c.base > 0) ? Math.max(1 - c.base, delta) : delta;
            c.auto += this.speciesDelta[key];
        }
        const outranked = this.augmentIssues.characteristic;
        for ( const item of this.parent.items ) {
            // Core p.106: an augment is a fact of the body only once fitted — a bag improves nothing.
            if ( (item.system.subType !== "augment") || !item.system.equipped || outranked.includes(item.id) ) continue;
            for ( const modifier of item.system.augment?.modifiers ?? [] ) {
                const c = this.characteristics[modifier.characteristic];
                if ( !c || !Number.isFinite(modifier.value) ) continue;
                c.auto += modifier.value;
                this.augmentDelta[modifier.characteristic] = (this.augmentDelta[modifier.characteristic] ?? 0) + modifier.value;
            }
        }
        for ( const entry of this.characteristicLog ) {
            for ( const [key, delta] of Object.entries(entry.changes ?? {}) ) {
                if ( this.characteristics[key] ) this.characteristics[key].auto += delta;
            }
        }
    }

    /**
     * Everything below is recomputed from the characteristics and the carried items on every
     * prepare, so none of it is written to the database and none of it can go stale.
     * @inheritDoc
     */
    prepareDerivedData() {
        super.prepareDerivedData();
        this.#prepareLossLog();

        // Derived, never typed: a typed code would be a second source of truth for the same fact.
        const replaced = Object.assign({}, ...this.speciesItems.map(item => item.system.replacements ?? {}));
        this.upp = CharacterData.UPP_ORDER
            .map(key => MGT2Helper.uppDigit((this.characteristics[replaced[key]] ?? this.characteristics[key]).max)).join("");

        this.#prepareTreatment();
        if (this.hitsRuleApplies) this.states.incapacitated = this.stunIncapacitated;
        this.#prepareTraining();
        this.#prepareWealth();
        // Companion p.80: END days before starvation tells, then twice END more at DM-2.
        const end = this.characteristics.endurance?.value ?? 0;
        this.starvation = { before: end, impaired: end * 2 };

        this.inventory = { armor: 0, weight: 0, encumbrance: { normal: 0, heavy: 0 } };
        this.prepareArmor();
        this.#prepareComputers();
        this.prepareWeight();
        this.prepareEncumbrance();
        this.prepareCheckModifiers();
    }

    /**
     * Folio 49: a characteristic reduced to 0 by ageing is a crisis for life, and one a creation injury took
     * there, where the rule is on, lasts until care lifts it. ACS1 folio 275: PSI aged to 0 is the loss of its abilities.
     */
    #prepareLossLog() {
        const running = {};
        const injury = Rules.on("creationInjuryToZero");
        let aged = false;
        let lost = false;
        const hurt = new Set();
        for ( const entry of this.characteristicLog ) {
            for ( const [key, delta] of Object.entries(entry.changes ?? {}) ) {
                const c = this.characteristics[key];
                if ( !c ) continue;
                running[key] = (running[key] ?? (c.base + (this.speciesDelta[key] ?? 0))) + delta;
                if ( MGT2.CharacteristicCare.crisisExempt.includes(key) ) {
                    lost ||= (entry.source === "ageing") && (running[key] <= 0) && ((running[key] - delta) > 0);
                }
                else if ( running[key] > 0 ) hurt.delete(key);
                else if ( entry.source === "ageing" ) aged = true;
                else if ( injury && (entry.source === "injury") ) hurt.add(key);
            }
        }
        this.states.ageingCrisis = aged || (hurt.size > 0);
        this.states.psiLost = lost;
    }

    /**
     * Companion p.4's Wealth, read off the cash the ledger already tracks: the highest rung whose
     * printed month's cash the Traveller has. Below the first rung is WLT 0.
     */
    #prepareWealth() {
        if ( !Rules.on("wealth") ) return void (this.wealth = null);
        const credits = this.finance.credits;
        const ladder = MGT2.Wealth.ladder;
        let score = 0;
        for ( const rung of ladder ) if ( credits >= rung.credits ) score = rung.score;
        this.wealth = { score, dm: ActorBaseData.getModifier(score),
            cash: ladder.find(rung => rung.score === score)?.credits ?? 0 };
    }

    /** Which of the two treatment procedures the patient qualifies for (Core p.82-83). */
    #prepareTreatment() {
        const damaged = this.damagedLinks.length;
        const spent = this.states.firstAidUsed;
        // Under the Hits rule no three characteristics are counted: surgery is the referee's flag alone.
        const counted = !this.hitsInForce;
        this.states.surgeryByRule = counted && spent && (damaged >= 3);
        this.states.needsSurgery = this.states.surgeryRequired || this.states.surgeryByRule;
        // Restoring one of the three to its maximum is what moves a patient here from surgery.
        this.states.canMedicalCare = spent && (damaged >= 1) && (counted ? (damaged <= 2) : !this.states.needsSurgery);
    }

    /**
     * Core p.55's Study Periods and Companion p.41-42's Experience Points move the same record, so
     * one pass derives both.
     */
    #prepareTraining() {
        const period = MGT2.TrainingPeriodWeeks;
        Object.assign(this.training, {
            weeksPerPeriod: period, live: 0, due: 0, weeksLogged: 0, pointsDedicated: 0 });

        for ( const programme of Object.values(this.training.programmes) ) {
            const companion = programme.engine === "companion";
            const target = programme.target;

            programme.held = (target.kind === "characteristic")
                ? (this.characteristics[target.key]?.max ?? null) : this.skillLevel(target.key);
            programme.next = (programme.held === null) ? 0 : programme.held + 1;
            programme.cost = CharacterData.trainingCost(target, programme.next);
            // Companion p.41's teaching check is INT whatever the programme buys; the stored
            // override is Core's Athletics device.
            programme.checkCharacteristic = companion ? "intellect"
                : (programme.characteristic || CharacterData.trainingCharacteristic(target));
            programme.barred = CharacterData.trainingBarred(target);

            const since = programme.log.slice(
                programme.log.findLastIndex(row => row.kind === "grant") + 1);
            programme.periodsNeeded = Math.max(1, programme.next);
            programme.periodsPassed = since.filter(row => (row.kind === "period") && row.ok).length;
            programme.periodsLeft = Math.max(0, programme.periodsNeeded - programme.periodsPassed);
            programme.weeksSpent = programme.weeks + programme.log.reduce((sum, row) =>
                sum + ((row.kind === "period") ? (row.amount || 0) : 0), 0);
            // Every amount, grants included, which is the Companion's reading.
            programme.xp = programme.log.reduce((sum, row) => sum + (row.amount || 0), 0);

            // Core: the check falls due on the eighth week.
            programme.checkDue = companion ? !!programme.teacher : (programme.weeks >= period);
            programme.complete = companion ? (programme.cost > 0) && (programme.xp >= programme.cost)
                : (programme.periodsPassed >= programme.periodsNeeded);
            programme.ready = programme.complete && !programme.closed && !programme.barred;
            const [done, of] = companion
                ? [programme.xp, programme.cost] : [programme.weeks, period];
            programme.percent = of > 0 ? Math.min(100, Math.round((done / of) * 100)) : 0;

            if ( programme.closed ) continue;
            this.training.live += 1;
            // `checkDue` says a check is AVAILABLE; `due` counts what is waiting on someone.
            if ( programme.ready || ((programme.engine !== "companion") && programme.checkDue) ) {
                this.training.due += 1;
            }
            this.training.weeksLogged += programme.weeksSpent;
            if ( companion ) this.training.pointsDedicated += programme.xp;
        }
    }

    /**
     * Companion p.42's two price tables: a skill costs by the level being bought and doubles per
     * level past the sixth; a characteristic costs its new value, and a mental one twice that.
     */
    static trainingCost(target, next) {
        if ( target.kind === "characteristic" ) {
            return MGT2.TrainingCosts.mental.includes(target.key) ? next * 2 : next;
        }
        const table = MGT2.TrainingCosts.skill;
        return table[next] ?? (table.at(-1) * (2 ** (next - table.length + 1)));
    }

    /** What the Core check is rolled on where the programme states nothing. */
    static trainingCharacteristic(target) {
        const athletics = MGT2.AthleticsTraining;
        if ( (target.kind !== "skill")
            || !athletics.skills.some(name => MGT2Helper.matchesSkill(target.key, name)) ) return "education";
        return Object.keys(athletics.specialities).find(key => athletics.specialities[key].some(speciality =>
            athletics.skills.some(skill => MGT2Helper.matchesSkill(target.key, `${skill} (${speciality})`)))) ?? "education";
    }

    /**
     * What neither book lets a programme reach: Jack-of-all-Trades "may never be learned or
     * improved" (Core p.55), and Companion p.42's table names five characteristics — so SOC, PSI
     * and the six the Core Rulebook never defines are not buyable either.
     */
    static trainingBarred(target) {
        if ( target.kind === "characteristic" ) {
            return !MGT2.TrainingCosts.physical.includes(target.key)
                && !MGT2.TrainingCosts.mental.includes(target.key);
        }
        return MGT2.Untrained.skills.some(name => MGT2Helper.matchesSkill(target.key, name));
    }

    /**
     * Core folio 110's four clauses about running software: the Bandwidth sum, the Tech Level gate,
     * the downgrade and the package count at Processing 0. Every one is ADVISORY — a package the
     * host cannot run keeps its `computerId` and is marked rather than refused.
     */
    #prepareComputers() {
        // A host is a `computer` Item, worn armour rated Computer/N, or a fitted augment carrying
        // Processing; `computerId` is a bare Item id that never required one type.
        const hosts = new Map();
        const running = new Map();
        const reserved = new Map();
        for (const item of this.parent.items) {
            if (!MGT2Helper.runsSoftware(item)) continue;
            item.system.processingUsed = 0;
            item.system.blockedSoftware = 0;
            hosts.set(item.id, item);
            running.set(item.id, 0);
            reserved.set(item.id, 0);
        }

        for (const item of this.parent.items) {
            if (item.type !== "item" || item.system.subType !== "software") continue;
            const host = hosts.get(item.system.software.computerId);
            if (!host) continue;

            // Under the software's Tech Level the host does not run it at all, so it spends nothing.
            const softwareTL = MGT2Helper.tlNumber(item.system.tl);
            const hostTL = MGT2Helper.tlNumber(host.system.tl);
            item.system.software.tlBlocked = (softwareTL !== null) && (hostTL !== null) && (softwareTL > hostTL);
            if (item.system.software.tlBlocked) {
                host.system.blockedSoftware += 1;
                continue;
            }

            host.system.processingUsed += item.system.software.bandwidthRun;
            // Core folio 112: the specialised rating is reserved for one named program, matched as
            // a printed name the way HG folio 20's /bis matches Jump Control.
            const named = MGT2Helper.specialised(host)?.software;
            if (named && MGT2Helper.matchesSkill(item.name, named)) {
                reserved.set(host.id, reserved.get(host.id) + item.system.software.bandwidthRun);
            }
            // CSC folio 66's exception: Interface runs alongside one other Bandwidth 0 program.
            if (!MGT2Helper.isInterfaceSoftware(item.name)) running.set(host.id, running.get(host.id) + 1);
        }

        for (const host of hosts.values()) {
            const processing = MGT2Helper.processing(host);
            // A ring-fenced pool and not a bigger one: only what the named program claims of the
            // bonus raises the cap.
            const bonus = Math.min(MGT2Helper.specialised(host)?.bonus ?? 0, reserved.get(host.id));
            host.system.processingCap = processing + bonus;
            host.system.overload = host.system.processingUsed > host.system.processingCap;
            // "Processing 0 can only run one Bandwidth 0 package at a time" — a count, which the
            // sum cannot reach: two Bandwidth-0 packages still sum to 0. Read off the cap, because
            // CSC folio 61's wafer jack is a Computer/2 for Expert programs and a 0 for the rest.
            host.system.overCrowded = (host.system.processingCap === 0) && (running.get(host.id) > 1);
        }
    }

    /**
     * CSC folio 70-71: each skill a running Expert package mimics, by its best rating — DM+1 to a holder through
     * an interface, the rating −1 to anyone else through Intellect. @type {object[]}
     */
    get expertSkills() {
        const rule = MGT2.ExpertSoftware;
        const named = (item, list) => list.some(entry => item.name.trim().toLowerCase().startsWith(entry));
        const runs = item => (item.type === "item") && (item.system.subType === "software") && !item.system.software.tlBlocked
            && MGT2Helper.runsSoftware(this.parent.items.get(item.system.software.computerId));
        const programs = this.parent.items.filter(runs);
        const best = new Map();
        for (const item of programs) {
            const skill = item.system.software.skill;
            const rating = item.system.software.bandwidthRun;
            if (!skill || !(rating >= 1)) continue;
            const host = this.parent.items.get(item.system.software.computerId);
            const beside = programs.filter(other => other.system.software.computerId === host.id);
            const held = this.skillLevel(skill) !== null;
            const access = held
                ? (MGT2Helper.matchesSkill(MGT2Helper.specialised(host)?.software ?? "", rule.host)
                    || beside.some(other => named(other, rule.skilled)))
                : beside.some(other => named(other, rule.unskilled));
            if (!access) continue;
            const slug = MGT2Helper.skillKey(skill);
            if ((best.get(slug)?.rating ?? 0) >= rating) continue;
            best.set(slug, { slug, skill, rating, held, program: item.name, ceiling: 8 + (2 * rating),
                characteristics: rule.characteristics });
        }
        return [...best.values()];
    }

    /** Core p.83: 3 + the patient's END DM + the doctor's Medic skill, per day. */
    medicalCarePoints(medic) {
        return 3 + this.enduranceDM + (Math.trunc(medic) || 0);
    }

    /** Take a dose. */
    applyRadiation(rads) {
        return this.takeDose(rads);
    }

    /**
     * Core p.83: a day of full rest returns 1D + END DM, but only the END DM while surgery is
     * required — which on a negative DM makes them worse instead.
     */
    get naturalHealingFormula() {
        const dm = this.enduranceDM;
        if (this.states.needsSurgery) return String(dm);
        return (dm === 0) ? "1d6" : `1d6${MGT2Helper.getFormulaDM(dm)}`;
    }

    /**
     * Core p.83: medical care and surgery take DM− equal to the Tech Level gap between the facility
     * and the highest *relevant* implant.
     * @returns {{tl: number, name: string}|null}   Null when no augment states one
     */
    get augmentTL() {
        let best = null;
        for (const item of this.parent.items) {
            if ((item.type !== "equipment") || (item.system.subType !== "augment") || !item.system.equipped) continue;
            const tl = MGT2Helper.tlNumber(item.system.tl);
            if (tl === null) continue;
            if (!best || (tl > best.tl)) best = { tl, name: item.name };
        }
        return best;
    }

    /** @type {Item[]} */
    get containers() {
        return this.parent.items.filter(i => i.type === "container").sort(MGT2Helper.compareByName);
    }

    /** Everything software can be loaded onto, which is what the software select offers. @type {Item[]} */
    get computers() {
        return this.parent.items.filter(i => MGT2Helper.runsSoftware(i)).sort(MGT2Helper.compareByName);
    }

    /** Core p.83, Companion p.50: a revive and a knockout hold only while the wound that set them stands. @inheritDoc */
    _onUpdate(changed, options, userId) {
        super._onUpdate(changed, options, userId);
        if ( (userId !== game.user.id) || !changed.system?.characteristics ) return;
        const states = this.parent._source.system.states ?? {};
        const awake = this.characteristics[this.stunLink]?.value > 0;
        const reset = {};
        if ( states.knockedOut && awake ) reset.knockedOut = false;
        const knocked = states.knockedOut && !awake && Rules.on("knockoutBlow") && !this.hitsInForce;
        if ( !knocked && !this.damageStates.unconscious ) {
            if ( states.consciousWound >= 0 ) reset.consciousWound = -1;
            if ( states.reviveFailures > 0 ) reset.reviveFailures = 0;
        }
        if ( !foundry.utils.isEmpty(reset) ) this.parent.update({ system: { states: reset } });
    }

    /** @inheritDoc */
    async _preCreate(data, options, user) {
        this.parent.updateSource({ prototypeToken: { actorLink: true } }); // QoL
    }

    /** Deleting a container takes its contents; deleting a computer or a weapon ejects what it runs or has fitted. */
    async onDeleteDescendantDocuments(parent, collection, documents, ids, options, userId) {
        if (userId !== game.user.id) return;
        const toDeleteIds = [];
        const itemToUpdates = [];

        for (const d of documents) {
            if (d.type === "container") {
                for (const item of this.parent.items) {
                    if (item.system.container?.id !== d._id) continue;
                    toDeleteIds.push(item.id, ...item.fitted.flatMap(f => [f.id, ...f.fitted.map(g => g.id)]));
                }
            } else if (d.type === "weapon") {
                for (const item of this.parent.items) {
                    if (item.system.fittedTo === d._id) itemToUpdates.push({ _id: item.id, "system.fittedTo": "" });
                }
            } else if (MGT2Helper.runsSoftware(d)) {
                for (const item of this.parent.items) {
                    if (item.system.software?.computerId === d._id) {
                        itemToUpdates.push({ _id: item.id, "system.software.computerId": "" });
                    }
                }
            }
        }

        if (toDeleteIds.length > 0) await this.parent.deleteEmbeddedDocuments("Item", toDeleteIds);
        if (itemToUpdates.length > 0) await this.parent.updateEmbeddedDocuments("Item", itemToUpdates);
    }
}
