import { MGT2 } from "./config.js";
import { createTrayEntryField } from "./datamodels.js";
import { MGT2Helper } from "./helper.js";
import { Rules } from "./rules.js";

const fields = foundry.data.fields;

/**
 * `flags.mgt2.chargen` — character creation's ledger, and the convention every later layer reads.
 * @extends {foundry.abstract.DataModel}
 */
export class ChargenState extends foundry.abstract.DataModel {
    static defineSchema() {
        return {
            // The term being played NOW, one-based.
            term: new fields.NumberField({ required: false, initial: 1, min: 1, integer: true }),

            // Where inside that term the loop is: the term IN PROGRESS, which must not outlive creation.
            step: new fields.StringField({
                required: false, blank: true, initial: "", choices: MGT2.CreationSteps }),

            // The tray of decisions creation defers.
            // ⚠ `() => []` and never `[]` here and below: a bare initial is ONE shared array, and
            // this model is built by hand, so `updateSource` writes it back into the schema itself.
            tray: new fields.ArrayField(createTrayEntryField({ pushed: true }), { initial: () => [] }),

            // Two ledgers, and neither can be derived.
            benefitRolls: new fields.ArrayField(createCounterEntryField(), { initial: () => [] }),
            skillRolls: new fields.ArrayField(createCounterEntryField(), { initial: () => [] }),

            // Named tracks scoped to the Traveller rather than to one career — a species
            // status that gates career access and moves NON-monotonically.
            tracks: new fields.TypedObjectField(new fields.SchemaField({
                value: new fields.NumberField({ required: false, nullable: true, initial: null, integer: true }),
                rung: new fields.StringField({ required: false, blank: true, trim: true, initial: "" }),
                // The high-water mark "highest rank reached" has to read, kept because a
                // track that falls cannot reconstruct it afterwards.
                high: new fields.NumberField({ required: false, nullable: true, initial: null, integer: true })
            }), { initial: () => ({}) }),

            // Folio 19's Connections Rule, an ALLOWANCE and not an outcome: two, each with a different Traveller.
            connections: new fields.ArrayField(new fields.SchemaField({
                with: new fields.StringField({ required: false, blank: true, trim: true, initial: "" }),
                skill: new fields.StringField({ required: false, blank: true, trim: true, initial: "" }),
                note: new fields.StringField({ required: false, blank: true, trim: true, initial: "" })
            }), { initial: () => [] }),

            // Folio 18: a refused qualification closes the TERM, so the refusal outlives its record.
            refusals: new fields.ArrayField(new fields.SchemaField({
                term: new fields.NumberField({ required: false, nullable: true, initial: null, integer: true }),
                career: new fields.StringField({ required: false, blank: true, trim: true, initial: "" }),
                // Where the Traveller went instead: the career the draft named, entered with no roll.
                drafted: new fields.StringField({ required: false, blank: true, trim: true, initial: "" }),
                // Core p.16: a refused education leaves the term open to a career.
                education: new fields.BooleanField({ required: false, initial: false }),
                assignment: new fields.StringField({ required: false, blank: true, trim: true, initial: "" })
            }), { initial: () => [] }),

            // The steps of a term no career record logs — an election made before the next career is dropped.
            loose: new fields.SchemaField({
                term: new fields.NumberField({ required: false, nullable: true, initial: null, integer: true }),
                steps: new fields.ArrayField(new fields.StringField({ required: true, blank: false }), { initial: () => [] })
            }),

            // Folio 50's shared skills package, and only the half that is spent: what a Traveller
            // has already taken out of the pool the table chose.
            packagePicks: new fields.ArrayField(
                new fields.StringField({ required: true, blank: false, trim: true }), { initial: () => [] })
        };
    }
}

/** One signed row of a counter ledger. */
function createCounterEntryField() {
    return new fields.SchemaField({
        value: new fields.NumberField({ required: false, initial: 1, integer: true }),
        // Which career record earned or lost it, so a row that wipes a career's rolls can be
        // applied to that career and no other.
        career: new fields.StringField({ required: false, blank: true, trim: true, initial: "" }),
        term: new fields.NumberField({ required: false, nullable: true, initial: null, integer: true }),
        note: new fields.StringField({ required: false, blank: true, trim: true, initial: "" })
    });
}

export const CHARGEN_SCOPE = "mgt2";
export const CHARGEN_KEY = "chargen";
/** The flag a finished Traveller's package picks move to: `{name, picks}`. */
export const PACKAGE_TAKEN_KEY = "packageTaken";

/**
 * Reading and writing creation state, and the four derivations the term loop is not allowed to
 * write by hand.
 */
export const Chargen = {

    /** Never null: an actor not in creation reads as a blank ledger, so a caller asks one question. */
    read(actor) {
        const stored = actor?.getFlag(CHARGEN_SCOPE, CHARGEN_KEY);
        return new ChargenState(stored ?? {}, { strict: false });
    },

    isInCreation(actor) {
        return actor?.getFlag(CHARGEN_SCOPE, CHARGEN_KEY) !== undefined;
    },

    /**
     * A Traveller creation has written nothing on: no career, no skill, no score. A species is the
     * frame creation reads, never something it produced, so choosing one first keeps the door open.
     */
    isBlank(actor) {
        if ( actor?.type !== "character" ) return false;
        if ( actor.items.some(item => ["career", "talent"].includes(item.type)) ) return false;
        return actor.system.characteristicKeys.every(key =>
            (key in MGT2.DamageTracks) || (actor.system.characteristics[key].base === 0));
    },

    /** **The roster, with no session document behind it**. @returns {Actor[]} */
    roster() {
        return game.actors.filter(actor => this.isInCreation(actor));
    },

    async start(actor, state = {}) {
        if ( this.isInCreation(actor) ) return actor;
        await actor.setFlag(CHARGEN_SCOPE, CHARGEN_KEY, new ChargenState(state, { strict: false }).toObject());
        // The frame's tracks are born here, because a caste number rolled at the first step it is
        // read at would be rolled after the check that reads it.
        await this.ensureTracks(actor);
        return actor;
    },

    /** The whole model is written back, so an array field replaces rather than merges. */
    async update(actor, changes) {
        const next = this.read(actor);
        next.updateSource(changes);
        return actor.setFlag(CHARGEN_SCOPE, CHARGEN_KEY, next.toObject());
    },

    /** The "finished" action, discarding exactly the state that should not survive creation. */
    async finish(actor) {
        if ( !this.isInCreation(actor) ) return actor;
        // Folio 50's package is the table's: what this Traveller took must outlive their creation,
        // or the pool gets a pick back that raised a skill they already held.
        const picks = this.read(actor).packagePicks;
        if ( picks.length ) {
            const pool = game.settings.get(CHARGEN_SCOPE, "chargenPackage")?.name ?? "";
            await actor.setFlag(CHARGEN_SCOPE, PACKAGE_TAKEN_KEY, { name: pool, picks: [...picks] });
        }
        return actor.unsetFlag(CHARGEN_SCOPE, CHARGEN_KEY);
    },

    /** The species Item, which IS the creation frame and the only route to the term loop. @returns {Item|undefined} */
    frame(actor) {
        return actor?.items.find(item => item.type === "species");
    },

    /**
     * The sexes this Traveller's species declares — the closed set `personal.sex` may hold, and the
     * only thing that puts the control on a sheet: a species printing no sexed law declares none,
     * and its Travellers are never asked.
     * @returns {string[]}
     */
    sexes(actor) {
        return this.frame(actor)?.system.frame.sexes ?? [];
    },

    /**
     * The term as this Traveller's frame declares it, plus what that frame adds to the Core
     * sequence and what it deletes from it.
     * @returns {{sequence: string[], own: Set<string>, cut: Set<string>}}
     */
    steps(actor) {
        // The derivation belongs to the frame, so the item sheet's readout and the loop cannot
        // disagree; a Traveller with no species Item at all still runs the Core term.
        return this.frame(actor)?.system.termSequence
            ?? { sequence: [...MGT2.CoreTermSequence], own: new Set(), cut: new Set() };
    },

    /** The first law row that answers: sex is the Traveller's, role a rung on a declared track. */
    law(actor, rows) {
        if ( !rows?.length ) return null;
        const sex = fold(actor?.system.personal?.sex);
        // Through `track()` and never the stored rung: read raw, `trackRungPermanence` meant one thing
        // to a standing modifier and another to a species law — a fallen matriarch answered two ages.
        const roles = rows.some(row => row.role)
            ? Object.keys(this.read(actor).tracks).map(key => fold(this.track(actor, key).rung)) : [];
        return rows.find(row => (!row.sex || (fold(row.sex) === sex))
            && (!row.role || roles.includes(fold(row.role)))) ?? null;
    },

    /** Age as a **sum over the term log**, and never `18 + 4 × terms`. @returns {number} */
    age(actor, { open = false } = {}) {
        const frame = this.frame(actor)?.system.frame;
        const startAge = this.law(actor, frame?.startAge)?.age ?? MGT2.CreationDefaults.startAge;
        const termYears = frame?.termYears ?? MGT2.CreationDefaults.termYears;
        let years = 0;
        for ( const career of this.careers(actor) ) {
            for ( const term of servedRows(career.system, open) ) {
                if ( term.ages ) years += term.years ?? termYears;
            }
        }
        return startAge + years;
    },

    /** The terms one record counts as served. @returns {number} */
    termsIn(record, { open = false } = {}) {
        return record ? servedRows(record.system, open).length : 0;
    },

    /** Every term served, across every career record — the DM the ageing roll and PSI both read. */
    termsServed(actor, { open = false } = {}) {
        return this.careers(actor).reduce((count, career) =>
            count + this.termsIn(career, { open }), 0);
    },

    /**
     * The career records, in the order they were created — which is the order they were served, and
     * the order age accumulates in.
     * @returns {Item[]}
     */
    careers(actor) {
        return (actor?.items ?? []).filter(item => item.type === "career");
    },

    /** A career name's key: a held career translated by Babele answers to its stored name, as data names it. */
    careerKey(actor, name) {
        const key = MGT2Helper.skillSlug(name);
        const held = key && this.careers(actor).find(item => [item.name, item.flags?.babele?.originalName]
            .some(one => one && (MGT2Helper.skillSlug(one) === key)));
        return held ? MGT2Helper.skillSlug(held.flags?.babele?.originalName || held.name) : key;
    },

    /** The drafts the records show, event drafts apart. @returns {{drafted: number, byEvent: number}} */
    draftsTaken(actor) {
        let drafted = 0;
        let byEvent = 0;
        for ( const career of this.careers(actor) ) {
            if ( career.system.entryMode === "drafted" ) drafted++;
            else if ( career.system.entryMode === "draftedByEvent" ) byEvent++;
        }
        return { drafted, byEvent };
    },

    /** Companion p.13's Iron Man: a failed Survival killed this Traveller, and creation stops. */
    isDead(actor) {
        return this.careers(actor).some(career => career.system.exitMode === "died");
    },

    /** Is any career still open? */
    isServing(actor) {
        return this.careers(actor).some(career => career.system.exitMode === "stillServing");
    },

    /** A Traveller who has stopped but has not been torn down. */
    isDone(actor) {
        const careers = this.careers(actor);
        return careers.some(c => c.system.kind !== "preCareer") && !careers.some(c => c.system.exitMode === "stillServing");
    },

    /**
     * Every term this Traveller has served, in order, each with the age it was served at and the
     * events that fall inside it.
     * @returns {object[]}
     */
    timeline(actor) {
        const frame = this.frame(actor)?.system.frame;
        const termYears = frame?.termYears ?? MGT2.CreationDefaults.termYears;
        let age = this.law(actor, frame?.startAge)?.age ?? MGT2.CreationDefaults.startAge;
        let index = 0;
        const rows = [];
        for ( const career of this.careers(actor) ) {
            const system = career.system;
            const log = system.termLog?.length ? system.termLog : countOnlyTerms(system.terms);
            const first = rows.length;
            for ( const entry of log ) {
                const years = entry.ages ? (entry.years ?? termYears) : 0;
                rows.push({
                    index: ++index,
                    career, careerId: career.id, careerName: career.name,
                    assignment: system.assignment, rank: system.rank, ladder: system.ladder,
                    from: age, to: age + years, years,
                    survived: entry.survived, ejected: entry.ejected,
                    kind: entry.kind, note: entry.note, outcomes: [...(entry.outcomes ?? [])], closed: entry.closed,
                    // The track as of THIS term: every adjustment carries its term, so a past term
                    // reads by unwinding the ones that came after it.
                    track: trackAt(system.track, index),
                    events: []
                });
                age += years;
            }
            // `events[]` is dated by age and not by term, so each one lands in the term its age
            // falls in — the last term taking anything past the end or undated, because dropping a
            // line silently is worse than printing it late.
            const mine = rows.slice(first);
            if ( !mine.length ) continue;
            for ( const event of system.events ?? [] ) {
                const row = Number.isFinite(event.age) ? mine.find(one => one.to > event.age) : null;
                (row ?? mine.at(-1)).events.push(event);
            }
        }
        return rows;
    },

    /**
     * A timeline row's lines as the creation screen prints them; a line that is a dated event carries its age.
     * @returns {{tone: string, mark: string, text: string, age: number|null}[]}
     */
    termLines(row, frame) {
        const lines = [];
        const say = (tone, mark, key) => lines.push({ tone, mark, text: game.i18n.localize(key), age: null });
        if ( row.survived === true ) say("good", "✓", "MGT2.Chargen.Screen.Survived");
        if ( row.survived === false ) say("bad", "✗", "MGT2.Chargen.Screen.SurvivalFailed");
        // Ejection is a FIELD and never a phrase: a note reading "not ejected" would fool
        // any text match, which is why the row carries the boolean and this reads it.
        if ( row.ejected ) say("bad", "✗", "MGT2.Chargen.Screen.Ejected");
        // The term KIND is the frame's own vocabulary, so the label comes off the frame.
        const kind = frame?.termKinds?.find(entry => entry.key === row.kind);
        if ( row.kind ) lines.push({ tone: "", mark: "·", text: kind?.label || row.kind, age: null });
        // Each step appends to one note field, joined on " · "; the cell is a list of them.
        const notes = row.note ? row.note.split(" · ").filter(part => part.trim()) : [];
        // An event writes its lines into the note as it fires, so a copy whose every line is
        // already printed would print them twice: its age goes on the first of those lines instead.
        const ages = new Map();
        const extra = [];
        for ( const event of row.events ) {
            const age = Number.isFinite(event.age) ? event.age : null;
            const parts = event.description.split(" · ").filter(part => part.trim());
            if ( !parts.every(part => notes.includes(part)) ) extra.push({ tone: "", mark: "·", text: event.description, age });
            else if ( (age !== null) && parts.length && !ages.has(parts[0]) ) ages.set(parts[0], age);
        }
        for ( const part of notes ) lines.push({ tone: "", mark: "·", text: part, age: ages.get(part) ?? null });
        return lines.concat(extra);
    },

    /**
     * The check the frame runs at a named step, or null. @returns {object|null}
     * @param {string} key   A `MGT2.CreationSteps` key
     */
    stepCheck(actor, key) {
        return this.frame(actor)?.system.stepCheck(key) ?? null;
    },

    /**
     * The frame's declared tracks, materialised on the ledger.
     * @returns {Promise<object>}   The tracks, whether or not anything was written
     */
    async ensureTracks(actor) {
        const declared = this.frame(actor)?.system.frame.tracks ?? [];
        const tracks = foundry.utils.deepClone(this.read(actor).tracks);
        let wrote = false;
        for ( const definition of declared ) {
            if ( !definition.key || tracks[definition.key] ) continue;
            tracks[definition.key] = await initialTrack(definition);
            wrote = true;
        }
        if ( wrote ) await this.update(actor, { tracks });
        return tracks;
    },

    /**
     * Take named tracks off the ledger — what a frame leaving is owed. ⚠ Not `update`: a
     * `TypedObjectField` merges, so a key absent from the payload survives it and only a
     * `ForcedDeletion` reaches one.
     */
    async dropTracks(actor, keys) {
        const tracks = {};
        for ( const key of keys ?? [] ) tracks[key] = new foundry.data.operators.ForcedDeletion();
        return Object.keys(tracks).length
            ? actor.update({ flags: { [CHARGEN_SCOPE]: { [CHARGEN_KEY]: { tracks } } } }) : actor;
    },

    /**
     * One Traveller-scoped track, and the rung that answers for it — the highest ever held where a
     * rung once attained is kept.
     * @returns {{value: number, rung: string, high: number|null}}
     */
    track(actor, key) {
        const held = this.read(actor).tracks[key];
        const value = held?.value ?? 0;
        const high = held?.high ?? null;
        if ( (Rules.get("trackRungPermanence") !== "heldThenPermanent") || !(high > value) ) {
            return { value, rung: held?.rung ?? "", high };
        }
        const definition = this.frame(actor)?.system.frame.tracks.find(entry => entry.key === key);
        const rung = (definition?.kind === "enumerated") ? definition.values[high] : held.rung;
        return { value: high, rung: rung ?? held.rung ?? "", high };
    },

    /**
     * Move a frame-declared track, by rungs on an enumerated one and by points on a numeric one.
     * @returns {Promise<{value: number, rung: string, label: string, moved: boolean}|null>}   Null
     */
    async moveTrack(actor, key, delta) {
        const definition = this.frame(actor)?.system.frame.tracks.find(entry => entry.key === key);
        if ( !definition ) return null;
        const next = foundry.utils.deepClone(await this.ensureTracks(actor));
        const held = next[key];
        const floor = (definition.monotone || (Rules.get("trackRungPermanence") === "permanent")) ? (held.value ?? 0) : -Infinity;
        const value = Math.max(clampToTrack((held.value ?? 0) + delta, definition), floor);
        next[key] = {
            value,
            rung: (definition.kind === "enumerated") ? (definition.values[value] ?? held.rung) : held.rung,
            high: Math.max(held.high ?? value, value)
        };
        await this.update(actor, { tracks: next });
        return { ...next[key], label: definition.label || key, moved: value !== held.value,
            held: (delta < 0) && (floor !== -Infinity) && (value === (held.value ?? 0)) };
    },

    /**
     * The Benefit-roll total: a LEDGER and not a derivation.
     * @param {string} [career]   A career record id.
     */
    benefitRolls(actor, career) {
        return sumLedger(this.read(actor).benefitRolls, career);
    },

    /** The skill-roll total, same shape and for the same reason. */
    skillRolls(actor, career) {
        return sumLedger(this.read(actor).skillRolls, career);
    },

    /**
     * The tray entries that bear on one check, in the order they were written.
     * @param {string} check      One of `MGT2.TrayChecks`.
     * @param {string} [career]   The career being played, matched against a scoped entry.
     */
    pending(actor, check, career) {
        return this.read(actor).tray.filter(entry => bears(entry, check, career, name => this.careerKey(actor, name)));
    },

    /** Spend what a roll on this check consumed: its DMs, since every other kind is spent by its own reader. */
    async spendPending(actor, check, career) {
        if ( !check ) return actor;
        const state = this.read(actor);
        const tray = [];
        let spent = false;
        for ( const entry of state.tray ) {
            if ( !bears(entry, check, career, name => this.careerKey(actor, name)) || (entry.kind !== "dm")
                || (entry.duration !== "oneShot")
                || (entry.uses === null) ) {
                tray.push(plain(entry));
                continue;
            }
            spent = true;
            if ( entry.uses > 1 ) tray.push({ ...plain(entry), uses: entry.uses - 1 });
        }
        return spent ? this.update(actor, { tray }) : actor;
    },

    /**
     * The field that broke *"a value, a condition and a scope"*: an entry
     * may expire on HOW a career ended rather than on a term count, because a printed penalty runs
     * until the first career is left and then asks whether that was voluntary.
     */
    async expirePending(actor, career, exitMode, { education = false } = {}) {
        if ( !exitMode ) return actor;
        const state = this.read(actor);
        const key = this.careerKey(actor, career);
        const tray = state.tray.filter(entry => {
            if ( entry.expiresWhen === exitMode ) return false;
            // An entry waiting for the first career after graduation belongs to no career yet, nor does an
            // education's Benefit-roll entry, which `carryEducation` hands to that career.
            if ( education && entry.appliesTo.has("benefit") ) return true;
            return (entry.scope === "firstAfterGraduation") || !((entry.duration === "thisCareer")
                && (!entry.career || (this.careerKey(actor, entry.career) === key)));
        }).map(plain);
        return (tray.length === state.tray.length) ? actor : this.update(actor, { tray });
    },

    async pushPending(actor, entry) {
        const state = this.read(actor);
        return this.update(actor, { tray: [...state.tray.map(plain), { ...entry, term: entry.term ?? state.term }] });
    },

    /** Core p.46's *"in your next term"*: an entry left in one term lapses when the term after it closes. */
    async expireNextTerm(actor, closed) {
        const state = this.read(actor);
        const tray = state.tray.filter(entry => (entry.duration !== "nextTerm") || (entry.term === null)
            || (entry.term >= closed)).map(plain);
        return (tray.length === state.tray.length) ? actor : this.update(actor, { tray });
    },

    /**
     * Spend the first entry a reader used: one use off it, or the whole entry.
     * @param {function(object): boolean} match   Over a plain tray entry
     */
    /** Spend the entry a reader picked, matched on every field and never on a look-alike. */
    async spendExact(actor, entry, { whole = false } = {}) {
        const key = entryKey(entry);
        return this.spendEntry(actor, one => entryKey(one) === key, { whole });
    },

    /** The steps taken this term with no career record to log them on. @returns {string[]} */
    looseSteps(actor, term) {
        const loose = this.read(actor).loose;
        return (loose.term === term) ? [...loose.steps] : [];
    },

    async markLoose(actor, term, steps, { drop = "" } = {}) {
        const kept = [...this.looseSteps(actor, term), ...steps].filter(step => step !== drop);
        return this.update(actor, { loose: { term, steps: [...new Set(kept)] } });
    },

    async spendEntry(actor, match, { whole = false } = {}) {
        const tray = this.read(actor).tray.map(plain);
        const index = tray.findIndex(match);
        if ( index < 0 ) return actor;
        if ( !whole && (tray[index].uses > 1) ) tray[index] = { ...tray[index], uses: tray[index].uses - 1 };
        else if ( whole || (tray[index].uses !== null) ) tray.splice(index, 1);
        return this.update(actor, { tray });
    },

    /** Whether a qualification was refused in the term being played. */
    refusedThisTerm(actor, { education = false } = {}) {
        const state = this.read(actor);
        return state.refusals.some(entry => (entry.term === state.term) && (entry.education === education));
    },

    /** The career records still open. @returns {Item[]} */
    serving(actor) {
        return this.careers(actor).filter(career => career.system.exitMode === "stillServing");
    },

    /** Core p.18: one career at a time, a record never entered giving way to the new one; a shared table is never served. */
    async acceptsCareer(actor, data) {
        if ( (data?.system?.kind ?? "career") === "table" ) {
            ui.notifications.warn(game.i18n.format("MGT2.Chargen.Term.TableNotCareer", { career: data.name }));
            return false;
        }
        const refusal = this.restricted(actor, data);
        if ( refusal ) {
            ui.notifications.warn(refusal);
            return false;
        }
        const open = this.isInCreation(actor) ? this.serving(actor)[0] : null;
        if ( open && !open.system.termLog.some(entry => entry.closed || entry.steps.has("qualify")) ) await open.delete();
        else if ( open ) {
            ui.notifications.warn(game.i18n.format("MGT2.Chargen.Term.OneCareer", { career: open.name, name: actor.name }));
            return false;
        }
        return true;
    },

    /** A career's `restrictedTo`, and a species' minimum terms before another career: the refusal, or "". */
    restricted(actor, data) {
        const fold = MGT2Helper.skillSlug;
        const only = data?.system?.restrictedTo ?? {};
        const species = this.frame(actor);
        const base = name => fold(String(name ?? "").replace(/\s*\([^)]*\)\s*$/, ""));
        if ( only.species && !(species && [fold(species.name), base(species.name)].includes(fold(only.species))) ) {
            return game.i18n.format("MGT2.Chargen.Term.RestrictedSpecies", { career: data.name, species: only.species });
        }
        if ( only.sex && (fold(only.sex) !== fold(actor.system.personal?.sex)) ) {
            return game.i18n.format("MGT2.Chargen.Term.RestrictedSex", { career: data.name, sex: only.sex });
        }
        const barred = ((data?.system?.kind ?? "career") === "career") ? this.changeBarred(actor) : null;
        const named = this.read(actor).tray.some(entry => ["careerOffer", "careerForce"].includes(entry.kind)
            && [data?.name, data?.flags?.babele?.originalName].some(name => name && (fold(entry.value) === fold(name))));
        if ( !barred || named ) return "";
        return MGT2Helper.plural("MGT2.Chargen.Term.MinimumTermsRefused", barred.minimum,
            { species: species.name, career: barred.career });
    },

    /** ACS 1 p.19's minimum terms in a career before another: a career left by choice short of them, unless exempt. */
    changeBarred(actor, record = null) {
        const change = this.frame(actor)?.system.careerChange;
        if ( !change?.minimumTerms ) return null;
        const fold = MGT2Helper.skillSlug;
        const left = record ?? this.careers(actor).filter(career => (career.system.kind !== "preCareer")
            && (career.system.exitMode !== "stillServing")).at(-1);
        if ( !left || (!record && (left.system.exitMode !== "voluntary")) ) return null;
        if ( change.exceptCareers.some(name => fold(name) === fold(left.name)) ) return null;
        const terms = this.termsIn(left, { open: !!record });
        return (terms >= change.minimumTerms) ? null : { career: left.name, terms, minimum: change.minimumTerms };
    },

    /** The assignment being served, off the record's own copy of its template's tables. */
    assignment(record) {
        const assignments = record?.system.assignments ?? [];
        return assignments.find(entry => entry.name === record.system.assignment) ?? assignments[0] ?? null;
    },

    /**
     * How many careers came BEFORE this one, which is what a template's `perPreviousCareer` DM
     * multiplies.
     * @param {Item} [exclude]   The record being qualified for, which is not previous to itself
     */
    previousCareers(actor, exclude = null) {
        const counted = Rules.on("preCareerCountsAsCareer");
        return this.careers(actor).filter(career => (career !== exclude)
            && (counted || (career.system.kind !== "preCareer"))).length;
    },

    /** Core p.16's "the first career after graduation": entered, its entries bind to it; refused, they go. */
    async bindGraduation(actor, record, entered) {
        const tray = this.read(actor).tray.map(plain);
        const kept = tray.flatMap(entry => {
            if ( entry.scope !== "firstAfterGraduation" ) return [entry];
            // An offer of the first career is spent by entering it, and entering another ends it.
            if ( !entered || CAREER_NAMING.has(entry.kind) ) return [];
            return [{ ...entry, scope: "thisCareer", career: record.name }];
        });
        return tray.some(entry => entry.scope === "firstAfterGraduation") ? this.update(actor, { tray: kept }) : actor;
    },

    /** An education yields no Benefit roll (Core p.16): one won or lost there goes to the career entered after it. */
    async carryEducation(actor, record) {
        const schools = this.careers(actor).filter(item => (item.system.kind === "preCareer") && (item !== record));
        if ( !schools.length ) return actor;
        const ids = new Set(schools.map(item => item.id));
        const names = new Set(schools.map(item => MGT2Helper.skillSlug(item.name)));
        const state = this.read(actor);
        const moved = row => ids.has(row.career);
        const bound = entry => entry.appliesTo.has("benefit") && names.has(MGT2Helper.skillSlug(entry.career));
        if ( !state.benefitRolls.some(moved) && !state.tray.some(bound) ) return actor;
        return this.update(actor, {
            benefitRolls: state.benefitRolls.map(row => ({ ...row, ...(moved(row) ? { career: record.id } : {}) })),
            tray: state.tray.map(entry => ({ ...plain(entry), ...(bound(entry) ? { career: record.name } : {}) }))
        });
    },

    /** The rank number a later rule reads. */
    effectiveRank(record) {
        const rank = record?.system.rank ?? 0;
        if ( Rules.get("officerRankNumbering") !== "combined" ) return rank;
        return rank + (record?.system.enlistedRank ?? 0);
    },

    /**
     * Whether this Traveller owes an ageing roll at the end of the term just played.
     * @returns {boolean}
     */
    ageingDue(actor) {
        const defaults = MGT2.CreationDefaults;
        const ageing = this.law(actor, this.frame(actor)?.system.ageing);
        const byTerm = ageing ? ageing.fromTerm : defaults.ageingFromTerm;
        const byAge = ageing ? ageing.fromAge : defaults.ageingFromAge;
        const prefersTerms = Rules.get("ageingTriggerPrecedence") !== "age";
        // Folio 48 asks at the END of a term, so the one being played counts: 34 lands inside it.
        if ( (byTerm !== null) && (prefersTerms || (byAge === null)) ) {
            return this.termsServed(actor, { open: true }) >= byTerm;
        }
        if ( byAge !== null ) return this.age(actor, { open: true }) >= byAge;
        return false;
    }
};

/** Whether one tray entry bears on this check for this career — the predicate `pending` and
 *  `spendPending` must not disagree about. */
function bears(entry, check, career, keyOf = MGT2Helper.skillSlug) {
    if ( check && entry.appliesTo.size && !entry.appliesTo.has(check) ) return false;
    if ( !career || (entry.scope === "anyCareer") ) return true;
    const key = keyOf(career);
    // "The qualification roll for your NEXT career": every career but the one that granted it,
    // which is the whole difference from `anyCareer` and the reason the value exists.
    if ( entry.scope === "nextCareer" ) return !entry.career || (keyOf(entry.career) !== key);
    return !entry.career || (keyOf(entry.career) === key);
}

const fold = value => (value ?? "").trim().toLowerCase();

/** A row of the flag read back as something the flag will take again. */
function plain(entry) {
    const copy = { ...entry };
    if ( copy.appliesTo instanceof Set ) copy.appliesTo = [...copy.appliesTo];
    return copy;
}

/** The tray kinds whose `value` names a career. */
const CAREER_NAMING = new Set(["careerOffer", "careerForce", "unlock"]);

function entryKey(entry) {
    const copy = plain(entry);
    return JSON.stringify(Object.keys(copy).sort().map(key =>
        [key, Array.isArray(copy[key]) ? [...copy[key]].sort() : copy[key]]));
}

/**
 * A declared track's opening value.
 * @returns {Promise<{value: number, rung: string, high: number|null}>}
 */
async function initialTrack(definition) {
    if ( definition.kind === "enumerated" ) {
        const at = Math.max(definition.values.indexOf(definition.initial), 0);
        return { value: at, rung: definition.values[at] ?? definition.initial ?? "", high: at };
    }
    // The declaration carries the book's own `1D`, which the parser reads as an unresolved term and
    // throws on — the normalisation every transcribed page goes through.
    const rolled = definition.initial
        ? (await new Roll(MGT2Helper.damageFormula(definition.initial)).roll()).total : 0;
    const value = clampToTrack(rolled, definition);
    return { value, rung: "", high: value };
}

/**
 * An enumerated track is bounded by its own rungs at both ends — the value IS the index — while a
 * numeric one has only the cap its declaration prints.
 * @returns {number}
 */
function clampToTrack(value, definition) {
    if ( definition.kind === "enumerated" ) {
        return Math.min(Math.max(value, 0), Math.max(definition.values.length - 1, 0));
    }
    return (definition.cap === null) ? value : Math.min(value, definition.cap);
}

/** @returns {number} */
function sumLedger(entries, career) {
    return entries.reduce((total, entry) =>
        (career && entry.career && (entry.career !== career)) ? total : total + entry.value, 0);
}

/** A record written before `termLog` existed carries only a count. @returns {object[]} */
function countOnlyTerms(terms) {
    return Array.fromRange(terms ?? 0, 1).map(term =>
        ({ term, years: null, ages: true, survived: null, ejected: false, closed: true, kind: "",
            note: "" }));
}

/** The rows of one record that count as served: closed ones, and the open one only when asked. */
function servedRows(system, open) {
    const log = system?.termLog?.length ? system.termLog : countOnlyTerms(system?.terms);
    return open ? log : log.filter(entry => entry.closed);
}

/** @returns {{key: string, value: number, cap: number|null}|null} */
function trackAt(track, term) {
    if ( !track?.key ) return null;
    const later = (track.adjustments ?? []).reduce((sum, adjustment) =>
        ((adjustment.term !== null) && (adjustment.term > term)) ? sum + adjustment.value : sum, 0);
    return { key: track.key, value: (track.value ?? 0) - later, cap: track.cap };
}
