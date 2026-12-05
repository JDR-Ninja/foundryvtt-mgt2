import { MGT2 } from "./config.js";
import { Checks, renderRollCard } from "./checks.js";
import { CREW, PERSON } from "./combatant.js";
import { MGT2Helper } from "./helper.js";
import { RollPromptHelper } from "./roll-prompt.js";
import { Rules } from "./rules.js";

const fields = foundry.data.fields;

// A sub-type a SYSTEM declares is not namespaced: `Document.TYPES` reports ["base", "space"], so
// these are the strings `system.json` and `CONFIG.<Doc>.dataModels` both key on.
export const SPACE = "space";
export const SHIP = "ship";
export const MISSILE_SALVO = "missileSalvo";

/** Core folio 172: a missile that has not arrived within ten rounds runs out of fuel. */
const MISSILE_FUEL_ROUNDS = 10;

/** Core folio 173: a salvo launched at Distant range burns its fuel getting there. */
const DISTANT_SALVO_DM = -2;

/** Core folio 173's Smart bounds, which the referee reads against the target's Tech Level. */
const SMART_BOUNDS = Object.freeze({ min: 1, max: 6 });

/** Companion p.168: one die per hit, read against the layer's own kill number. */
const KILL_DIE = "d6";

/** The seven bands closest first, which is the order Core folio 165 prints and a step walks. */
const BANDS = Object.freeze(Object.keys(MGT2.ShipRangeBands));

/** The three steps a round is actually resolved in (Core folio 164). */
export const STEPS = Object.freeze(Object.keys(MGT2.CombatSteps).filter(key => key !== "reaction"));

const ID = /^[a-zA-Z0-9]{16}$/;

/** An Effect that holds for one named round. */
const roundEffect = () => new fields.SchemaField({
    effect: new fields.NumberField({ required: true, nullable: false, integer: true, initial: 0 }),
    round: new fields.NumberField({ required: false, nullable: true, integer: true, min: 0, initial: null })
});

/** Salvoes whose impact is being rolled: a second click before the first lands is dropped. */
const striking = new Set();

/** A player rolls their own ship's Initiative; the group is the referee's to write. */
export const SHIP_INITIATIVE_QUERY = "mgt2.shipInitiative";

/** Write a player's rolled Initiative, only for a ship that player owns. */
export async function onShipInitiative({ group: uuid, total } = {}, { user } = {}) {
    const group = foundry.utils.fromUuidSync(uuid, { strict: false });
    if ( (group?.type !== SHIP) || !Number.isFinite(total) ) return false;
    if ( !group.system.ship?.testUserPermission(user, "OWNER") ) return false;
    await group.update({ initiative: total });
    return true;
}

/** An attacker ticks the target's Evasive Action; the target's group is the referee's to write. */
export const SHIP_EVADE_QUERY = "mgt2.shipEvade";

/** Folio 171's Thrust for one dodge, spent by the GM for a player who owns a ship in that fight. */
export async function onShipEvade({ group: uuid } = {}, { user } = {}) {
    const group = foundry.utils.fromUuidSync(uuid, { strict: false });
    if ( group?.type !== SHIP ) return false;
    const fighting = group.parent.system.shipGroups?.some(entry => entry.system.ship?.testUserPermission(user, "OWNER"));
    if ( !user?.isGM && !fighting ) return false;
    return group.system.spendEvasion();
}

/**
 * A range band belongs to a PAIR of ships, and the map is keyed by the two CombatantGroup ids
 * sorted ascending and joined with a pipe.
 */
export function validPairKey(key) {
    const [a, b] = String(key).split("|");
    return ID.test(a ?? "") && ID.test(b ?? "") && (a < b);
}

/** A space combat encounter. */
export class SpaceCombatData extends foundry.abstract.TypeDataModel {
    static defineSchema() {
        return {
            // `STEPS` and not `MGT2.CombatSteps`: a combat can never be IN the reaction phase,
            // because there is no such phase to be in.
            step: new fields.StringField({
                required: true, blank: false, initial: "manoeuvre", choices: STEPS }),
            // The band is a property of a pair, which no Actor and no Item can hold — the argument
            // for the sub-type.
            bands: new fields.TypedObjectField(new fields.StringField({
                required: true, blank: false, choices: MGT2.ShipRangeBands
            }), { validateKey: validPairKey })
        };
    }

    /** The canonical key for a pair, whichever order the caller names the two groups in. */
    static pairKey(a, b) {
        return [a?.id ?? a, b?.id ?? b].sort().join("|");
    }

    /** Core folio 165's table read backwards, for a referee who would rather type a distance. */
    static bandForKm(km) {
        const distance = Math.max(0, Number(km) || 0);
        return BANDS.find(key => {
            const max = MGT2.ShipRangeBands[key].maxKm;
            return (max === null) || (distance <= max);
        }) ?? BANDS.at(-1);
    }

    /** The band index, so "one step closer" is arithmetic rather than a table. */
    static bandIndex(key) {
        return BANDS.indexOf(key);
    }

    /** One band toward `to`, or `from` itself once it is there. */
    static bandToward(from, to) {
        const here = BANDS.indexOf(from);
        const there = BANDS.indexOf(to);
        if ( (here < 0) || (there < 0) || (here === there) ) return from;
        return BANDS[here + Math.sign(there - here)];
    }

    /** Every ship in the fight. A ship is a group, because several people act at its initiative. */
    get shipGroups() {
        return this.parent.groups.filter(group => group.type === SHIP);
    }

    /** The band between two ship groups, or null while they have never been placed. */
    bandBetween(a, b) {
        return this.bands[SpaceCombatData.pairKey(a, b)] ?? null;
    }

    /** Set the band between two ship groups, or clear it by passing a falsy band. */
    async setBand(a, b, band) {
        const key = SpaceCombatData.pairKey(a, b);
        if ( !validPairKey(key) ) return this.parent;
        const value = MGT2.ShipRangeBands[band]
            ? band : new foundry.data.operators.ForcedDeletion();
        return this.parent.update({ system: { bands: { [key]: value } } });
    }

    /** Drop every pair a group was half of — what a ship leaving the fight takes with it. */
    async clearGroup(group) {
        const id = group?.id ?? group;
        const bands = {};
        for ( const key of Object.keys(this.parent.system.bands) ) {
            if ( key.split("|").includes(id) ) bands[key] = new foundry.data.operators.ForcedDeletion();
        }
        if ( !Object.keys(bands).length ) return this.parent;
        return this.parent.update({ system: { bands } });
    }
}

/** One ship in the fight: "one ship, several crew acting at its initiative". */
export class ShipGroupData extends foundry.abstract.TypeDataModel {
    static defineSchema() {
        return {
            thrust: new fields.SchemaField({
                // Core folio 165 splits Thrust between movement and combat manoeuvring, and prints
                // no closed list of manoeuvres — so a row is the station action's own label and the
                // points the pilot put behind it.
                spent: new fields.ArrayField(new fields.SchemaField({
                    label: new fields.StringField({ required: false, blank: true, trim: true, initial: "" }),
                    points: new fields.NumberField({
                        required: true, nullable: false, integer: true, min: 0, initial: 1 }),
                    // Only movement pays for a band change; docking and aiding gunners do not.
                    movement: new fields.BooleanField({ required: false, initial: false })
                }), { initial: [] }),
                // Core folio 166: "A ship can spend Thrust over multiple rounds to close or open a
                // category", so this is a running total carried between rounds and not an
                // allocation.
                banked: new fields.NumberField({
                    required: true, nullable: false, integer: true, min: 0, initial: 0 }),
                // What the bank is being spent on.
                target: new fields.SchemaField({
                    group: new fields.DocumentIdField({
                        required: false, nullable: true, initial: null, readonly: false }),
                    band: new fields.StringField({
                        required: false, blank: true, initial: "", choices: MGT2.ShipRangeBands })
                })
            }),
            // Core folio 164: every ship takes a step before any ship takes the next, so what the
            // order needs is which steps THIS ship has got through — a set, not a turn pointer.
            resolved: new fields.SetField(new fields.StringField({
                required: true, blank: false, choices: STEPS }), { required: false, initial: [] }),
            // Core folio 165: one Tactics (naval) check by the commander of a ship or of a whole
            // fleet, its Effect added to Initiative.
            tacticsEffect: new fields.NumberField({
                required: true, nullable: false, integer: true, initial: 0 }),
            // Core folio 171: the captain's Leadership Effect, even negative, on the next round's
            // Initiative only: `improve` waits for its round, `improved` is what the total carries.
            improve: roundEffect(),
            improved: roundEffect()
        };
    }

    /** A Tactics Effect entered once the Initiative is rolled moves the total by the difference. @inheritDoc */
    async _preUpdate(changes, options, user) {
        if ( (await super._preUpdate(changes, options, user)) === false ) return false;
        const next = changes.system?.tacticsEffect;
        if ( (next === undefined) || ("initiative" in changes) || !Number.isFinite(this.parent.initiative) ) return;
        const delta = (Math.trunc(Number(next)) || 0) - this.tacticsEffect;
        if ( delta ) changes.initiative = this.parent.initiative + delta;
    }

    /** Record the captain's Leadership Effect for the round after this one; 0 clears it. */
    async setImprove(effect) {
        const value = Math.trunc(Number(effect)) || 0;
        const round = (this.parent.parent?.round ?? 0) + 1;
        return this.parent.update({ system: { improve: { effect: value, round: value ? round : null } } });
    }

    /** The turn of the round: an Effect leaves the total after its round and the waiting one enters. */
    improveChanges(ended) {
        const finite = Number.isFinite(this.parent.initiative);
        let total = this.parent.initiative;
        const system = {};
        if ( this.improved.effect && (this.improved.round <= ended) ) {
            if ( finite ) total -= this.improved.effect;
            system.improved = { effect: 0, round: null };
        }
        const { effect, round } = this.improve;
        if ( effect && (round === ended + 1) && finite ) {
            total += effect;
            system.improved = { effect, round };
            system.improve = { effect: 0, round: null };
        } else if ( effect && (round !== null) && (round <= ended) ) system.improve = { effect: 0, round: null };
        if ( !Object.keys(system).length ) return null;
        return { system, ...((finite && (total !== this.parent.initiative)) ? { initiative: total } : {}) };
    }

    /** The Combatants in this group. */
    get combatants() {
        const id = this.parent.id;
        return this.parent.parent.combatants.filter(combatant => combatant._source.group === id);
    }

    /** The ship: the one member of the group carrying a spacecraft Actor. */
    get ship() {
        return this.combatants.find(combatant => combatant.actor?.type === "spacecraft")?.actor ?? null;
    }

    /** The crew, in the ship's own roster order. */
    get crew() {
        // The roster row's index is the order.
        const at = combatant => combatant.system.stationIndex ?? Number.MAX_SAFE_INTEGER;
        return this.combatants.filter(combatant => combatant.type === CREW)
            .sort((a, b) => at(a) - at(b));
    }

    /** Whoever holds a duty this encounter, at most one for the two unique duties (folio 164). */
    crewOn(duty) {
        return this.crew.find(combatant => combatant.system.duty === duty) ?? null;
    }

    /**
     * Core folio 164 closes pilot and captain to one holder each and binds the two gunner duties to
     * a named mount.
     */
    get dutyIssues() {
        const held = new Set();
        const duplicated = [];
        const unmounted = [];
        for ( const combatant of this.crew ) {
            const duty = MGT2.CombatDuties[combatant.system.duty];
            if ( !duty ) continue;
            // The one that took it first holds it legitimately, so only the ones after it are flagged.
            if ( duty.unique ) {
                if ( held.has(combatant.system.duty) ) duplicated.push(combatant.id);
                else held.add(combatant.system.duty);
            }
            if ( combatant.system.unmounted ) unmounted.push(combatant.id);
        }
        return { duplicated, unmounted, any: (duplicated.length > 0) || (unmounted.length > 0) };
    }

    /** Core folio 165: 2D + the PILOT's Pilot skill + the ship's Thrust score. */
    get pilotSkill() {
        const pilot = this.crewOn("pilot")?.actor;
        if ( !pilot ) return this.ship?.system.pilotSkill ?? 0;
        // Core folio 59: the best Pilot held, and the unskilled DM−3 when none is.
        const levels = (pilot.items ?? []).filter(item => (item.type === "talent")
            && (item.system.subType === "skill") && MGT2Helper.matchesSkill(item.name, "pilot"))
            .map(item => item.system.level ?? 0);
        return levels.length ? Math.max(...levels) : RollPromptHelper.untrained(pilot).dm;
    }

    /** Core folio 165, plus the commander's Tactics (naval) Effect. */
    get initiativeFormula() {
        const thrust = this.ship?.system.drives.effectiveThrust ?? 0;
        const parts = ["2d6"];
        // `SpacecraftData#initiative` is not read here — this pilot is whoever took the duty, not
        // the ship's standing one — so the standing DM is summed in rather than inherited.
        const base = this.pilotSkill + thrust + (this.ship?.system.modifiers.initiative.dm ?? 0);
        if ( base ) parts.push(MGT2Helper.term(base));
        if ( this.tacticsEffect ) parts.push(MGT2Helper.term(this.tacticsEffect));
        return parts.join(" ");
    }

    /** Thrust the drive can put out this round, criticals folded in (Core folio 165). */
    get available() {
        return this.ship?.system.drives.effectiveThrust ?? 0;
    }

    get allocated() {
        return this.thrust.spent.reduce((sum, row) => sum + row.points, 0);
    }

    /** Only movement pays for a band change (Core folio 166). */
    get movement() {
        return this.thrust.spent.reduce((sum, row) => sum + (row.movement ? row.points : 0), 0);
    }

    /** Core folio 171: evasive action is paid for with Thrust the pilot did NOT spend. */
    get held() {
        return Math.max(0, this.available - this.allocated);
    }

    /** Core folio 171: one unspent Thrust per attack dodged, refused once none is left. */
    async spendEvasion() {
        if ( this.held <= 0 ) {
            ui.notifications.warn(game.i18n.format("MGT2.SpaceCombat.NoThrustToEvade", { name: this.parent.name }));
            return false;
        }
        const spent = [...this.thrust.spent.map(row => ({ ...row })),
            { label: game.i18n.localize("MGT2.SpaceCombat.EvasiveAction"), points: 1, movement: false }];
        await this.parent.update({ system: { thrust: { spent } } });
        return true;
    }

    get opponent() {
        const id = this.thrust.target.group;
        const group = id ? this.parent.parent.groups.get(id) : null;
        return (group?.type === SHIP) ? group : null;
    }

    /** The band the pair is at now — which is what a change out of it costs (folio 166). */
    get currentBand() {
        const other = this.opponent;
        return other ? (this.parent.parent.system?.bandBetween?.(this.parent, other) ?? null) : null;
    }

    get cost() {
        return MGT2.ShipRangeBands[this.currentBand]?.thrust ?? 0;
    }

    get shortfall() {
        return Math.max(0, this.cost - this.thrust.banked);
    }

    /**
     * Core folio 166: two ships closing on each other add the Thrust each puts into movement; one
     * running from the other subtracts the lower from the higher.
     */
    get closingRate() {
        const other = this.opponent?.system;
        if ( !other || (other.thrust.target.group !== this.parent.id) ) return this.movement;
        const from = SpaceCombatData.bandIndex(this.currentBand);
        const mine = SpaceCombatData.bandIndex(this.thrust.target.band);
        const theirs = SpaceCombatData.bandIndex(other.thrust.target.band);
        const together = (from < 0) || (mine < 0) || (theirs < 0)
            || (Math.sign(mine - from) === Math.sign(theirs - from));
        return together ? (this.movement + other.movement) : (this.movement - other.movement);
    }

    /** Roll the ship's Initiative where the table sees it; a player's total is written by the referee. */
    async rollInitiative() {
        if ( this.parent.type !== SHIP ) return this.parent;
        if ( !this.parent.canUserModify(game.user, "update") && !this.ship?.isOwner ) {
            return void ui.notifications.warn(game.i18n.localize("MGT2.SpaceCombat.NoPermission"));
        }
        const roll = await foundry.dice.Roll.create(this.initiativeFormula).evaluate();
        await roll.toMessage({ speaker: ChatMessage.getSpeaker({ actor: this.ship }),
            flavor: game.i18n.format("COMBAT.RollsInitiative", { name: this.parent.name }) });
        if ( this.parent.canUserModify(game.user, "update") ) return this.parent.update({ initiative: roll.total });
        const gm = game.users.activeGM;
        if ( !gm || !game.user.hasPermission("QUERY_USER") ) return void ui.notifications.warn(game.i18n.localize("MGT2.SpaceCombat.NoPermission"));
        await gm.query(SHIP_INITIATIVE_QUERY, { group: this.parent.uuid, total: roll.total });
        return this.parent;
    }

    /**
     * What this round's manoeuvre comes to, read while every ship still holds what it allocated.
     */
    get movementPlan() {
        const rate = this.closingRate;
        const banked = Math.max(0, this.thrust.banked + rate);
        const cost = this.cost;
        const opponent = this.opponent;
        const wanted = this.thrust.target.band;
        // A pair that has arrived pays nothing more: `bandToward` answers the band it is already at
        // once the target is reached, so without this test the bank is charged the cost of a change
        // that never happens, every round the declaration stands.
        const moves = Boolean(opponent && cost && wanted
            && (wanted !== this.currentBand) && (banked >= cost));
        return { rate, cost, opponent, moves,
            banked: moves ? (banked - cost) : banked,
            band: moves ? SpaceCombatData.bandToward(this.currentBand, wanted) : null };
    }

    /**
     * End of round for one ship.
     * @param {object} [plan]   `movementPlan`, taken before any ship was written
     */
    async endRound(plan) {
        if ( this.parent.type !== SHIP ) return this.parent;
        const settled = plan ?? this.movementPlan;
        // Ended on its own rather than by the Combat, this ship has to apply its own change or it
        // would bank past the cost forever.
        if ( !plan && settled.moves ) {
            await this.parent.parent.system?.setBand?.(this.parent, settled.opponent, settled.band);
        }
        return this.parent.update({
            system: { thrust: { banked: settled.banked, spent: [] }, resolved: [] } });
    }

    /** Tick a step off, or back on — the referee's own mark, the way the tracker's turn pointer is. */
    async toggleResolved(step) {
        if ( !STEPS.includes(step) ) return this.parent;
        const resolved = new Set(this.resolved);
        if ( resolved.has(step) ) resolved.delete(step);
        else resolved.add(step);
        return this.parent.update({ system: { resolved: Array.from(resolved) } });
    }
}

/**
 * Core folios 172-173: a flight of missiles, tracked between the ship that launched it and the ship
 * it is aimed at. A `Combatant` with no Actor, because a salvo is a contact and not a hull.
 */
export class MissileSalvoData extends foundry.abstract.TypeDataModel {
    static defineSchema() {
        return {
            // Core folio 173: "Apply DM+1 to the attack roll for every missile in the salvo", so
            // the count is the salvo's whole weight and not a detail of it.
            count: new fields.NumberField({
                required: true, nullable: false, integer: true, min: 0, initial: 1 }),
            // What electronic warfare and point defence took out.
            removed: new fields.NumberField({
                required: true, nullable: false, integer: true, min: 0, initial: 0 }),
            // The ship group it is flying at, and the one that fired it.
            target: new fields.DocumentIdField({
                required: false, nullable: true, initial: null, readonly: false }),
            firedBy: new fields.DocumentIdField({
                required: false, nullable: true, initial: null, readonly: false }),
            // The missile Item on the firing ship, which carries the damage and the traits.
            weapon: new fields.DocumentIdField({
                required: false, nullable: true, initial: null, readonly: false }),
            // Core folio 172's Missile Flight table is read from where the salvo was FIRED and not
            // from where the ships are now.
            launchBand: new fields.StringField({
                required: true, blank: false, initial: "medium", choices: MGT2.ShipRangeBands }),
            // Core folio 173: "a salvo may only be subjected to Electronic Warfare once per round,
            // no matter how many sensor operators are available".
            jammedRound: new fields.NumberField({
                required: false, nullable: true, integer: true, min: 0, initial: null }),
            // Companion p.167: what is in the air. Stored rather than read off the launcher, which
            // carries a rack and never says what the rack holds.
            missileClass: new fields.StringField({
                required: true, blank: false, initial: "standard", choices: MGT2.MissileClasses })
        };
    }

    /** The class row, which is `standard` for anything the referee did not label. */
    get classRow() {
        return MGT2.MissileClasses[this.missileClass] ?? MGT2.MissileClasses.standard;
    }

    /** Companion p.168: a torpedo survives a hit that kills a missile outright. */
    get tough() {
        return this.classRow.tough === true;
    }

    /** Companion p.167 gives the DM "within this range", which is the band the class may be fired at. */
    get inClassRange() {
        const max = this.classRow.maxBand;
        return !max || (BANDS.indexOf(this.launchBand) <= BANDS.indexOf(max));
    }

    #group(id) {
        const group = id ? this.parent.parent?.groups.get(id) : null;
        return (group?.type === SHIP) ? group : null;
    }

    get targetGroup() {
        return this.#group(this.target);
    }

    get shooterGroup() {
        return this.#group(this.firedBy);
    }

    /** The missile itself, while the ship that fired it is still in the fight. */
    get missile() {
        return this.weapon ? (this.shooterGroup?.system.ship?.items.get(this.weapon) ?? null) : null;
    }

    get remaining() {
        return Math.max(0, this.count - this.removed);
    }

    get eliminated() {
        return this.remaining <= 0;
    }

    /** Core folio 172's Missile Flight table, read from the band the salvo was fired at. */
    get flightRounds() {
        return MGT2.MissileFlight[this.launchBand] ?? 0;
    }

    get impactRound() {
        return (this.parent.roundJoined ?? this.parent.parent?.round ?? 0) + this.flightRounds;
    }

    get roundsLeft() {
        return Math.max(0, this.impactRound - (this.parent.parent?.round ?? 0));
    }

    get arriving() {
        return this.roundsLeft <= 0;
    }

    /** Core folio 172: ten rounds in flight and it is inert. Stated, never enforced. */
    get inert() {
        const flown = (this.parent.parent?.round ?? 0) - (this.parent.roundJoined ?? 0);
        return flown >= MISSILE_FUEL_ROUNDS;
    }

    /**
     * Core folio 172: "Missiles used against targets within Adjacent or Close ranges lose any Smart
     * trait they possess."
     */
    get smart() {
        return MGT2Helper.hasTrait(this.loaded?.traits, "smart")
            && !MGT2.ShipRangeBands[this.launchBand]?.dogfight;
    }

    /** Core p.77: the round in the launcher overrides the launcher's own damage and traits. */
    get loaded() {
        return this.missile?.system.effective ?? this.missile?.system ?? null;
    }

    /** Take rounds out of the flight. */
    async remove(count) {
        const wanted = Math.max(0, Math.trunc(Number(count) || 0));
        if ( !wanted ) return this.parent;
        return this.parent.update({
            system: { removed: Math.min(this.count, this.removed + wanted) } });
    }

    /**
     * Core folio 173: a Difficult (10+) Electronics (sensors) check removes its Effect in missiles,
     * and the same salvo takes one attempt a round however many operators try.
     * @param {number} effect   The Effect of the check the sensor operator already rolled
     */
    async jam(effect) {
        const round = this.parent.parent?.round ?? 0;
        if ( this.jammedRound === round ) {
            ui.notifications.warn(game.i18n.format("MGT2.SpaceCombat.SalvoJammed",
                { name: this.parent.name }));
            return this.parent;
        }
        const taken = Math.max(0, Math.trunc(Number(effect) || 0));
        return this.parent.update({ system: {
            jammedRound: round, removed: Math.min(this.count, this.removed + taken) } });
    }

    /**
     * Core folio 173's attack roll: the missiles left, and nothing the gunner or the range gives;
     * the firing ship's Launch Solution/X adds X (HG folio 74), the target's Evade/X takes X off.
     */
    get attackRows() {
        const entries = [[game.i18n.localize("MGT2.SpaceCombat.SalvoMissiles"), this.remaining]];
        const solution = this.shooterGroup?.system.ship?.system.softwareRating?.("launchSolution") ?? 0;
        if ( solution ) entries.push([game.i18n.localize("MGT2.ShipSoftware.launchSolution"), solution]);
        const evade = this.targetGroup?.system.ship?.system.softwareRating?.("evade") ?? 0;
        if ( evade ) entries.push([game.i18n.localize("MGT2.ShipSoftware.evade"), -evade]);
        if ( this.launchBand === "distant" ) {
            entries.push([game.i18n.localize(MGT2.ShipRangeBands.distant.label), DISTANT_SALVO_DM]);
        }
        const row = this.classRow;
        if ( Rules.on("defenceMissiles") && row.attackDM && this.inClassRange ) {
            entries.push([game.i18n.localize(row.label), row.attackDM]);
        }
        return Checks.modifiers(entries);
    }

    /**
     * Companion p.168: each hit kills one missile outright, and a torpedo only on its layer's own
     * number — so the roll is one die per hit and the kills are the faces that reach it.
     * @param {string} layer   A key of `MGT2.MissileDefenceLayers`
     * @param {number} hits    How many of the defending missiles hit, which the referee has rolled
     */
    async intercept(layer, hits) {
        const kills = MGT2.MissileDefenceLayers[layer]?.kills;
        // "Each interceptor missile can target one incoming missile", so a hit past the last one in
        // the air has nothing to kill and rolls no die.
        const wanted = Math.min(this.remaining, Math.max(0, Math.trunc(Number(hits) || 0)));
        if ( !kills || !wanted ) return this.parent;

        const threshold = kills[this.tough ? "torpedo" : "missile"];
        if ( threshold === null ) return this.remove(wanted);

        const roll = await new Roll(`${wanted}${KILL_DIE}`).roll();
        const killed = roll.dice[0].results.filter(die => die.result >= threshold).length;
        const defender = this.targetGroup?.system.ship ?? null;
        await roll.toMessage({
            author: game.user.id,
            speaker: defender ? ChatMessage.getSpeaker({ actor: defender }) : null,
            content: await renderRollCard({
                roll,
                rollTypeName: this.parent.name,
                rollObjectName: game.i18n.localize(MGT2.MissileDefenceLayers[layer].label),
                lines: [MGT2Helper.plural(this.tough
                    ? "MGT2.SpaceCombat.SalvoKilledTorpedoes" : "MGT2.SpaceCombat.SalvoKilledMissiles",
                killed, { target: threshold })]
            })
        });
        return this.remove(killed);
    }

    /**
     * Core folio 173: the salvo attacks in the Attack Step, and on a hit its damage is rolled as
     * for one missile and multiplied by the Effect.
     */
    async attack() {
        const target = this.targetGroup;
        if ( striking.has(this.parent.uuid) ) return null;
        if ( !target || this.eliminated ) {
            ui.notifications.warn(game.i18n.format("MGT2.SpaceCombat.SalvoNoTarget",
                { name: this.parent.name }));
            return null;
        }
        const rows = this.attackRows;
        striking.add(this.parent.uuid);
        try { return await this.#strike(target, rows); }
        finally { striking.delete(this.parent.uuid); }
    }

    /** The impact itself; the salvo is spent by it, so a second click finds nothing in the air. */
    async #strike(target, rows) {
        const outcome = await Checks.resolve({
            formula: ["2d6", ...rows.parts].join(""), difficulty: "Average" });
        if ( !outcome ) return null;
        const remaining = this.remaining;

        const missile = this.missile;
        const loaded = this.loaded;
        const round = missile?.system.round ?? null;
        const hit = outcome.effect >= 0;
        // Folio 173: "the Effect cannot be higher than the number of remaining missiles". The floor
        // of 1 is the damage pipeline's own, which multiplies after armour and never by zero.
        const multiple = Math.max(1, Math.min(outcome.effect, remaining));
        const lines = [];
        if ( this.smart ) {
            lines.push(game.i18n.format("MGT2.SpaceCombat.SalvoSmart", SMART_BOUNDS));
        }
        lines.push(MGT2Helper.plural(hit ? "MGT2.SpaceCombat.SalvoHit" : "MGT2.SpaceCombat.SalvoMissed",
            remaining, { name: target.name, multiple, missiles: remaining }));

        const flags = { mgt2: {} };
        if ( hit && loaded?.damage ) {
            flags.mgt2.damage = {
                formula: loaded.damage,
                rollObjectName: round?.name ?? missile.name,
                rollTypeName: this.parent.name,
                // The Effect is the multiplier here and never an addition to the dice, which is the
                // whole of folio 173's Impact paragraph.
                effect: 0,
                critEffect: outcome.effect,
                strengthDM: 0,
                scale: missile.system.scale ?? "spacecraft",
                multiple,
                ...MGT2Helper.damageTraits(loaded.traits, { missile: true }),
                damageType: Array.from(missile.system.damageType ?? [])
            };
        }

        await this.parent.update({ system: { removed: this.count } });
        return Checks.post(outcome, {
            actor: this.shooterGroup?.system.ship ?? null,
            label: this.parent.name,
            flags,
            difficulty: "Average",
            rollTypeName: this.parent.name,
            rollObjectName: round?.name ?? missile?.name
                ?? game.i18n.localize("MGT2.SpaceCombat.Salvo"),
            modifiers: rows.terms,
            lines,
            showRollDamage: Boolean(flags.mgt2.damage)
        });
    }

    /**
     * A salvo has no Initiative of its own, so it acts with the ship that fired it — which is what
     * Core folio 173 does by resolving it in that round's Attack Step.
     */
    get initiativeFormula() {
        return this.shooterGroup?.system.initiativeFormula ?? "2d6";
    }
}

/** @extends {CombatantGroup} */
export class MGT2CombatantGroup extends CombatantGroup {

    async rollInitiative() {
        return this.system?.rollInitiative?.() ?? this;
    }
}

/** @extends {Combat} */
export class MGT2Combat extends Combat {

    /**
     * Put a ship in the fight: one CombatantGroup for the ship, one plain Combatant carrying the
     * spacecraft Actor — which is what lets the group read the ship's Thrust and pilot — and one
     * `crew` Combatant per row of `spacecraft.system.crew[]`.
     * @param {Actor} actor                        A `spacecraft`
     * @param {string} [options.band]              A key of `MGT2.ShipRangeBands`
     * @param {CombatantGroup} [options.relativeTo]  The contact the band is measured against
     * @returns {Promise<CombatantGroup|null>}
     */
    async addShip(actor, { band, relativeTo } = {}) {
        if ( (actor?.type !== "spacecraft") || (this.type !== SPACE) ) return null;
        // A ship is its Actor here, so a second one from the same Actor shares its identity and hull.
        if ( this.system.shipGroups.some(group => group.system.ship?.id === actor.id) ) {
            ui.notifications.warn(game.i18n.format("MGT2.SpaceCombat.SharedShip", { name: actor.name }));
        }

        const [group] = await this.createEmbeddedDocuments("CombatantGroup",
            [{ type: SHIP, name: actor.name, img: actor.img }]);

        const combatants = [{ actorId: actor.id, group: group.id, name: actor.name, img: actor.img }];
        for ( const [index, station] of actor.system.crew.entries() ) {
            let crew = null;
            if ( station.actor ) {
                try { crew = foundry.utils.fromUuidSync(station.actor); } catch { crew = null; }
            }
            // Core folio 164 calls anyone aboard without a duty a Passenger, which is the schema's
            // initial value — the book has the referee assign duties as the battle begins, so
            // guessing one off the station's name would be inventing an answer.
            combatants.push({
                type: CREW,
                group: group.id,
                actorId: game.actors.has(crew?.id) ? crew.id : null,
                name: crew?.name || station.name || actor.items.get(station.role)?.name || "",
                system: { station: index }
            });
        }
        await this.createEmbeddedDocuments("Combatant", combatants);

        if ( band ) {
            const others = relativeTo ? [relativeTo]
                : this.system.shipGroups.filter(entry => entry.id !== group.id);
            for ( const other of others ) await this.system.setBand(group, other, band);
        }
        return group;
    }

    /**
     * Core folio 172: "A salvo is all the missiles launched by a ship against a single target in
     * the same combat round." One Combatant, no Actor, flying on the table's clock.
     * @param {CombatantGroup} from      The ship group that fired
     * @param {CombatantGroup} at        The ship group it is aimed at
     * @param {string} [options.weapon]  The missile Item id on the firing ship
     * @param {number} [options.count]   How many are in the air
     * @param {string} [options.band]    The band it was fired at, which sets its flight time
     * @param {string} [options.missileClass]  A key of `MGT2.MissileClasses`
     * @returns {Promise<Combatant|null>}
     */
    async addSalvo(from, at, { weapon = null, count = 1, name, missileClass = "standard" } = {}) {
        if ( (this.type !== SPACE) || (from?.type !== SHIP) || (at?.type !== SHIP) ) return null;
        const band = this.system.bandBetween(from, at);
        const launchBand = MGT2.ShipRangeBands[band] ? band : "medium";
        const row = MGT2.MissileClasses[missileClass] ?? MGT2.MissileClasses.standard;
        // Companion p.167 caps each defence missile at a band, and the launch is refused past it
        // rather than flown at a penalty — the folio prints no penalty.
        if ( Rules.on("defenceMissiles") && row.maxBand
            && (BANDS.indexOf(launchBand) > BANDS.indexOf(row.maxBand)) ) {
            ui.notifications.warn(game.i18n.format("MGT2.SpaceCombat.SalvoOutOfClassRange", {
                name: game.i18n.localize(row.label),
                band: game.i18n.localize(MGT2.ShipRangeBands[row.maxBand].label) }));
            return null;
        }
        const missile = weapon ? from.system.ship?.items.get(weapon) : null;
        // The contact is named for what is in the air, so a rack loaded with a round flies the
        // round's name and not the launcher's.
        const flew = missile?.system.round ?? missile ?? null;
        const [combatant] = await this.createEmbeddedDocuments("Combatant", [{
            type: MISSILE_SALVO, actorId: null,
            name: name || game.i18n.format("MGT2.SpaceCombat.SalvoName",
                { name: flew?.name ?? game.i18n.localize("MGT2.SpaceCombat.Salvo"), target: at.name }),
            ...(flew?.img ? { img: flew.img } : {}),
            system: {
                count: Math.max(1, Math.trunc(count)),
                target: at.id, firedBy: from.id, weapon: missile?.id ?? null,
                launchBand,
                missileClass: MGT2.MissileClasses[missileClass] ? missileClass : "standard"
            }
        }]);
        return combatant ?? null;
    }

    /** Spend the target's Thrust for an Evasive Action the attacker's prompt kept, through the GM if need be. */
    static async evade(group) {
        if ( group?.type !== SHIP ) return false;
        if ( group.canUserModify(game.user, "update") ) return group.system.spendEvasion();
        const gm = game.users.activeGM;
        if ( !gm || !game.user.hasPermission("QUERY_USER") ) {
            return void ui.notifications.warn(game.i18n.localize("MGT2.SpaceCombat.NoPermission"));
        }
        return gm.query(SHIP_EVADE_QUERY, { group: group.uuid });
    }

    /** Every missile salvo still in the air. Named apart from the fleet chapter's own. */
    get missileSalvoes() {
        return this.combatants.filter(combatant => combatant.type === MISSILE_SALVO);
    }

    /** Core folio 165 rolls once per ship, on its group: Roll All rolls each ship not rolled yet. @inheritDoc */
    async rollAll(options) {
        if ( this.type !== SPACE ) return super.rollAll(options);
        return this.#rollShips(() => true);
    }

    /** The ships no player owns. @inheritDoc */
    async rollNPC(options) {
        if ( this.type !== SPACE ) return super.rollNPC(options);
        return this.#rollShips(group => !group.system.ship?.hasPlayerOwner);
    }

    async #rollShips(test) {
        for ( const group of this.system.shipGroups ) {
            if ( Number.isFinite(group.initiative) || !test(group) ) continue;
            if ( !group.canUserModify(game.user, "update") && !group.system.ship?.isOwner ) continue;
            await group.system.rollInitiative();
        }
        return this;
    }

    /** Reset clears the ships' Initiative too, and a Leadership Effect riding on it. @inheritDoc */
    async resetAll(options) {
        await super.resetAll(options);
        if ( (this.type !== SPACE) || !this.canUserModify(game.user, "update") ) return this;
        const empty = { effect: 0, round: null };
        const updates = this.system.shipGroups.map(group => ({ _id: group.id, initiative: null,
            system: { improve: empty, improved: empty } }));
        if ( updates.length ) await this.updateEmbeddedDocuments("CombatantGroup", updates);
        return this;
    }

    /** A ship's Initiative lives on its group, which core never re-sorts on, so the order follows it here. @inheritDoc */
    _onUpdateDescendantDocuments(parent, collection, documents, changes, options, userId) {
        super._onUpdateDescendantDocuments(parent, collection, documents, changes, options, userId);
        if ( (collection !== "groups") || !changes.some(change => "initiative" in change) ) return;
        this.setupTurns();
        if ( this.isView ) ui.combat.render();
    }

    /** Take a ship out of the fight. @returns {Promise<Combat|null>} */
    async removeShip(group) {
        if ( (group?.type !== SHIP) || (group.parent !== this) ) return null;
        await this.system.clearGroup(group);
        // Its salvoes go with it: a flight aimed at or fired by a ship no longer here has no panel to be cleared from.
        const salvoes = this.missileSalvoes.filter(salvo => [salvo.system.target, salvo.system.firedBy].includes(group.id));
        const ids = [...group.system.combatants, ...salvoes].map(combatant => combatant.id);
        if ( ids.length ) await this.deleteEmbeddedDocuments("Combatant", ids);
        return group.delete();
    }

    /** Core p.73: the ambush DM+6 and DM-6 are "for the first round only". */
    async #endAmbush() {
        const updates = this.combatants.filter(c => (c.type === PERSON) && MGT2.Ambush[c.system.ambush])
            .map(c => ({ _id: c.id, "system.ambush": "",
                ...(Number.isFinite(c.initiative) ? { initiative: Math.round((c.initiative - MGT2.Ambush[c.system.ambush].dm) * 100) / 100 } : {}) }));
        if ( updates.length ) await this.updateEmbeddedDocuments("Combatant", updates);
    }

    /** Core p.75: a Reaction's DM-1 falls on the next set of actions, which the turn just ended was. @inheritDoc */
    async _onEndTurn(combatant, context) {
        await super._onEndTurn(combatant, context);
        if ( (combatant?.type !== PERSON) || (!combatant.system.reactions.length && !combatant.system.forgone) ) return;
        await combatant.update({ system: { reactions: [], forgone: false } });
    }

    /**
     * Core folio 164: the round ends with the Actions Step and the next one opens on the Manoeuvre
     * Step, so the step resets and everything a round caps is released — one action per crew
     * member, the reactions each has used, and the Thrust the pilot allocated, which banks on its
     * way out.
     * @inheritDoc
     */
    async _onEndRound(context) {
        await super._onEndRound(context);
        // Core runs this on the step from round 0 to round 1 too, when no round has been played.
        if ( context?.round === 0 ) {
            // Only a Leadership Effect typed before the start waits for round 1.
            if ( this.type === SPACE ) for ( const group of this.system.shipGroups ) {
                const improve = group.system.improveChanges(0);
                if ( improve ) await group.update(improve);
            }
            return;
        }
        // A second engine on the same document family ends its own round: HG folio 115's fleet
        // sub-type carries `endRound` on its Combat model, and `space` on each ship group.
        if ( this.type !== SPACE ) {
            if ( context?.round === 1 ) await this.#endAmbush();
            return this.system?.endRound?.();
        }
        // Every reading is taken BEFORE any ship is written, and one pair changes band once: folio
        // 166 adds two closing ships' movement together, so both ledgers have to pay the same cost
        // against the band they are both still in.
        const plans = this.system.shipGroups.map(group => ({ group, ...group.system.movementPlan }));
        const changed = new Set();
        for ( const plan of plans ) {
            const key = plan.opponent ? SpaceCombatData.pairKey(plan.group, plan.opponent) : null;
            if ( plan.moves && key && !changed.has(key) ) {
                changed.add(key);
                await this.system.setBand(plan.group, plan.opponent, plan.band);
            }
            await plan.group.system.endRound(plan);
            const improve = plan.group.system.improveChanges(context?.round ?? this.round);
            if ( improve ) await plan.group.update(improve);
        }
        const updates = this.combatants.filter(combatant => combatant.type === CREW)
            .map(combatant => ({ _id: combatant.id, system: { spent: { action: false, reactions: [] } } }));
        if ( updates.length ) await this.updateEmbeddedDocuments("Combatant", updates);
        if ( this.system.step !== "manoeuvre" ) await this.update({ system: { step: "manoeuvre" } });
    }
}
