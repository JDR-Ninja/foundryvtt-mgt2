import { renderRollCard } from "./checks.js";
import { CreditSplit } from "./credit-split.js";
import { MGT2Helper } from "./helper.js";
import { copyItemWithContents } from "./item.js";
import { LootScreen } from "./loot.js";
import { LootSeat } from "./loot-seat.js";
import { frameCard } from "./request.js";

const fields = foundry.data.fields;
const { VideoHelper } = foundry.helpers.media;

export const LOOT = "loot";

/** What the referee's browser keeps for itself: a ChatMessage reaches every client whole. */
export const LEDGER_SETTING = "loot.ledger";

export const NEW_STASH = "new";

const LOOT_QUERY = "mgt2.loot";
const LOOT_TIMEOUT = 15000;
const CLOSED = Object.freeze(["applied", "withdrawn"]);
const STATES = Object.freeze(["open", "applying", ...CLOSED]);

/** Why a request is refused. The words are the asker's own client's. */
const REFUSALS = Object.freeze(["Over", "Deleted", "NoLine", "Amount", "Forged"]);

export const isToken = doc => doc?.documentName === "Token";
const loc = key => game.i18n.localize(`MGT2.Loot.${key}`);
const say = (key, data) => game.i18n.format(`MGT2.Loot.${key}`, data);

export class LootError extends Error {}

/**
 * A share, plain data from end to end. What the referee keeps back is held beside it, never in it.
 * `remainder` is a stash's uuid, `new`, or null for what stays on the bodies.
 * @typedef {{state: "open"|"applying"|"applied"|"withdrawn", stopped: boolean, auto: boolean, credits: number,
 *   remainder: string|null, bodies: {uuid: string, id: string, name: string, img: string, unseen: boolean}[],
 *   lines: LootLine[],
 *   roster: {actor: string, name: string, img: string, ready: boolean, share: number, purse?: number, paid: boolean}[]}} LootState
 */

/**
 * One object: `item` on the body `source`, or the dropped Item `find`. `whole` cannot be divided, so `weight` is the
 * lot's and not a unit's; `left` is what a stack is lowered to, fixed before the write.
 * @typedef {{id: string, source: string|null, item: string|null, find: string|null, name: string, img: string,
 *   quantity: number, weight: number, whole: boolean, locked: boolean, implant: boolean, left?: number, done: boolean,
 *   claims: {actor: string, quantity: number, copy?: string, done?: boolean}[],
 *   rolls: {actor: string, totals: number[]}[]}} LootLine
 */

/**
 * What every client may read of a split. Its bodies and its lines go by ids of their own: no uuid of an NPC, an Item
 * or a stash is written here, nor anything kept back.
 */
export class LootMessageData extends foundry.abstract.TypeDataModel {
    static defineSchema() {
        const id = (options = {}) => new fields.StringField({ required: true, blank: false, ...options });
        const text = () => new fields.StringField({ required: false, blank: true, initial: "" });
        const count = (initial = 0) => new fields.NumberField({ required: true, nullable: false, integer: true, min: 0, initial });
        const flag = () => new fields.BooleanField({ required: false, initial: false });
        // ⚠ Not `embedded: false`: an unlinked token's Actor uuid carries a Token segment.
        const actor = () => new fields.DocumentUUIDField({ type: "Actor", required: true, nullable: false, blank: false });
        const list = schema => new fields.ArrayField(new fields.SchemaField(schema), { initial: [] });
        return {
            state: id({ initial: "open", choices: STATES }),
            stopped: flag(),
            auto: flag(),
            credits: count(),
            bodies: list({ id: id(), name: text(), img: text(), unseen: flag() }),
            roster: list({ actor: actor(), name: text(), img: text(), ready: flag(), share: count() }),
            lines: list({
                id: id(),
                body: new fields.StringField({ required: false, blank: false, nullable: true, initial: null }),
                name: text(), quantity: count(1),
                weight: new fields.NumberField({ required: true, nullable: false, min: 0, initial: 0 }),
                whole: flag(), locked: flag(), implant: flag(), gone: flag(),
                claims: list({ actor: actor(), quantity: count(1) }),
                rolls: list({ actor: actor(), totals: new fields.ArrayField(count(), { initial: [] }) })
            })
        };
    }

    /** @inheritDoc */
    async renderHTML(options = {}) {
        const content = await foundry.applications.handlebars.renderTemplate(
            "systems/mgt2/templates/chat/loot-open.html", this.#card());
        return frameCard(this.parent, content, options);
    }

    #card() {
        // Posted by a player from the console, it has no referee behind it.
        if ( isForged(this.parent) ) return { at: loc("Card.forged") };
        const open = this.state === "open";
        const { bodies, roster, lines } = LootShare.told(this.toObject());
        const button = game.user.isGM ? ((open || (this.state === "applying")) && "OpenShare")
            : (open && roster.some(one => LootShare.owns(one.actor)) && "Choose");
        return {
            at: open ? LootShare.readyCount(roster) : loc(`Card.${this.stopped ? "stopped" : this.state}`),
            objects: MGT2Helper.plural("MGT2.Loot.Objects", lines.length),
            sum: open ? this.credits : 0,
            bodies: LootShare.faces(bodies),
            roster: open ? LootShare.faces(roster).map(one => ({ ...one, said: loc(`Ready.${LootShare.readiness(one)}`) })) : [],
            button: button ? loc(button) : ""
        };
    }
}

function isForged(card) {
    return Boolean(card?.author) && !card.author.isGM;
}

/** Who writes a split: the referee who opened it, whose browser holds its ledger, else the active referee. */
export function keeperOf(card) {
    if ( isForged(card) ) return null;
    const author = card?.author;
    return (author?.active && author.isGM) ? author : game.users.activeGM;
}

/**
 * The bodies, the Travellers and what each of them takes, away from any window: the players go on choosing, and the
 * validation goes on writing, with the referee's window closed.
 */
export class LootShare {

    static #shares = new Map();

    static #lane = Promise.resolve();

    /** @type {LootState} */
    state = { state: "open", stopped: false, auto: false, credits: 0, remainder: null, bodies: [], roster: [], lines: [] };

    kept = new Set();

    /** The pictures a person may be shown by, first choice first, keyed by uuid. @type {Map<string, string[]>} */
    #art = new Map();

    broken = new Set();

    applying = false;

    /** Validate is pressed: what was changed before it is still to be written, and nothing more is taken. */
    #pressed = false;

    /** The referee is typing a number: its first digits are no sum to validate. */
    typing = false;

    /** ⚠ A redraw reads the message again: between a change and its publication, that would undo the change. */
    #writing = false;

    #stamp = undefined;

    app = null;

    message = null;

    /** Whether the state has what the message does not say: the Items behind the lines, and what is kept back. */
    #whole = true;

    get card() {
        return this.message ? (game.messages.get(this.message) ?? null) : null;
    }

    /** Whether this tab writes the split: one tab of a browser does, and only where the ledger is. */
    get held() {
        return this.#whole && LootSeat.held;
    }

    get busy() {
        return this.applying || this.#pressed;
    }

    /** Nothing is added, ticked or removed once the writing has begun. */
    get canEdit() {
        return !this.#pressed && this.#live;
    }

    get #live() {
        return game.user.isGM && this.held && !this.applying && (this.state.state === "open")
            && (!this.message || (keeperOf(this.card)?.isSelf === true));
    }

    get halted() {
        return !this.busy && (this.state.state === "applying");
    }

    /** The share as everyone may know it: the lines kept back are absent. */
    get offered() {
        return { ...this.state, lines: this.state.lines.filter(line => !this.kept.has(line.id)) };
    }

    static docOf(uuid) {
        try { return foundry.utils.fromUuidSync(uuid); } catch { return null; }
    }

    static itemOf(line) {
        return line.source ? (LootShare.docOf(line.source)?.items?.get(line.item) ?? null) : LootShare.docOf(line.find);
    }

    static taken(line) {
        return line.claims.reduce((sum, claim) => sum + claim.quantity, 0);
    }

    static contested(line) {
        return LootShare.taken(line) > line.quantity;
    }

    static owns(uuid, user = game.user) {
        return LootShare.docOf(uuid)?.testUserPermission(user, "OWNER") === true;
    }

    static played(uuid) {
        return game.users.some(user => user.active && !user.isGM && LootShare.owns(uuid, user));
    }

    static readiness({ actor, ready }) {
        return ready ? "Yes" : LootShare.played(actor) ? "No" : "Away";
    }

    static readyCount(roster) {
        return MGT2Helper.plural("MGT2.Loot.ReadyCount", roster.filter(one => one.ready).length, { total: roster.length });
    }

    static carried(item) {
        return ("container" in item.system) && (item.system.natural !== true);
    }

    static listed(item) {
        const host = item.fittedHost;
        return LootShare.carried(item) && !item.softwareHost && !(host && LootShare.carried(host))
            && !item.siblings?.get(item.system.container?.id);
    }

    static divisible(item) {
        return !["container", "computer"].includes(item.type) && !item.fitted.length
            && !item.siblings?.some(entry => entry.softwareHost === item);
    }

    /** What a line says of its Item. A worn armour arrives unequipped, so it weighs its full mass. */
    static #describe(item) {
        const whole = !LootShare.divisible(item);
        const off = item.system.equipped ? item.clone({ "system.equipped": false }, { keepId: true }) : item;
        const mass = off.getTotalWeight();
        const quantity = item.system.quantity ?? 1;
        return { name: item.name, img: item.img, quantity, whole, locked: item.system.locked === true,
            implant: item.system.subType === "augment",
            weight: whole ? mass : MGT2Helper.roundWeight(mass / Math.max(1, quantity)) };
    }

    static #lineOf(item, source = item.parent) {
        return { id: foundry.utils.randomID(), source: source?.uuid ?? null, item: source ? item.id : null,
            find: source ? null : item.uuid, ...LootShare.#describe(item), claims: [], rolls: [], done: false };
    }

    static #initials(name) {
        const letters = name.split(/\s+/).map(word => word.match(/[\p{L}\p{N}]/u)?.[0]).filter(Boolean);
        return letters.slice(0, 2).join("").toUpperCase();
    }

    /** People ready to draw: two who look alike are numbered, and the number is part of what they are called. */
    static faces(people) {
        const initials = one => one.faceless ? "?" : LootShare.#initials(one.name);
        const look = one => one.img || initials(one);
        return people.map(one => {
            const alike = people.filter(other => look(other) === look(one));
            const no = (alike.length > 1) ? (alike.indexOf(one) + 1) : 0;
            return { ...one, no, initials: initials(one), label: no ? `${one.name} (${no})` : one.name };
        });
    }

    /** A body as the table may see it: one whose token is hidden has neither name nor picture. */
    static publicBody({ uuid, name, img, unseen }) {
        return unseen ? { uuid, unseen, name: loc("Unseen"), img: "", faceless: true } : { uuid, unseen, name, img };
    }

    /** Whether every token a body stands by is hidden, those of the scene in view deciding first. */
    static #hidden(actor) {
        const all = actor.isToken ? [actor.token] : game.scenes.contents.flatMap(scene =>
            scene.tokens.filter(token => token.actorLink && (token.actorId === actor.id)));
        const here = all.filter(token => token.parent === canvas.scene);
        const tokens = here.length ? here : all;
        return (tokens.length > 0) && tokens.every(token => token.hidden);
    }

    /** Core's placeholder says nothing about who it is, and a moving picture plays in no cell. */
    #picture(uuid) {
        return (this.#art.get(uuid) ?? []).find(src => src && (src !== CONST.DEFAULT_TOKEN)
            && !this.broken.has(src) && !VideoHelper.hasVideoExtension(src)) ?? "";
    }

    #paint(actor, token) {
        this.#art.set(actor.uuid, (actor.type === "npc") ? [token.texture.src, actor.img] : [actor.img, token.texture.src]);
    }

    /** Who stands behind an NPC: one from the directory is its tokens on this scene, each with its own Items. */
    static #standing(doc) {
        if ( isToken(doc) || doc.isToken ) return [doc];
        const tokens = canvas.scene?.tokens.filter(token => (token.actorId === doc.id) && token.actor) ?? [];
        return tokens.length ? tokens : [doc];
    }

    addBody(doc) {
        const added = [];
        for ( const one of doc ? LootShare.#standing(doc) : [] ) {
            const actor = isToken(one) ? one.actor : one;
            if ( (actor?.type !== "npc") || actor.pack || this.state.bodies.some(body => body.uuid === actor.uuid) ) continue;
            const token = isToken(one) ? one : (one.token ?? one.prototypeToken);
            this.#paint(actor, token);
            const name = token.name || actor.name;
            this.state.bodies.push({ uuid: actor.uuid, id: foundry.utils.randomID(), name,
                img: this.#picture(actor.uuid), unseen: LootShare.#hidden(actor) });
            this.#read(actor);
            added.push(name);
        }
        return added;
    }

    addTravellers(docs) {
        const added = [];
        for ( const doc of docs ) {
            const actor = isToken(doc) ? doc.actor : doc;
            if ( (actor?.type !== "character") || actor.pack || this.state.roster.some(one => one.actor === actor.uuid) ) continue;
            this.#paint(actor, actor.token ?? actor.prototypeToken);
            this.state.roster.push({ actor: actor.uuid, name: actor.name, img: this.#picture(actor.uuid),
                ready: false, share: 0, paid: false });
            added.push(actor.name);
        }
        if ( added.length ) this.even();
        return added;
    }

    /** A find is copied off the sidebar or a compendium, and weighs what comes along with it. */
    async addFind(item) {
        const line = LootShare.#lineOf(item, null);
        line.quantity = Math.max(1, line.quantity);
        const copies = await copyItemWithContents(item, "", 0, "", new Set());
        if ( copies.length > 1 ) {
            const mass = ({ system }) => system.weightless ? 0 : ((system.weight ?? 0) * (system.quantity ?? 1));
            line.whole = true;
            line.weight = item.system.weightless ? 0
                : MGT2Helper.roundWeight(copies.reduce((sum, one) => sum + mass(one), 0));
        }
        return this.write(() => {
            if ( this.message ) this.kept.add(line.id);
            this.state.lines.push(line);
        });
    }

    remove(person) {
        const { state } = this;
        if ( state.bodies.some(body => body.uuid === person) ) {
            for ( const line of state.lines.filter(entry => entry.source === person) ) this.removeLine(line);
            state.bodies = state.bodies.filter(body => body.uuid !== person);
            return;
        }
        for ( const line of state.lines ) {
            this.#set(line, person, 0);
            line.rolls = line.rolls.filter(roll => roll.actor !== person);
        }
        state.roster = state.roster.filter(one => one.actor !== person);
        this.even();
    }

    removeLine(line) {
        this.offer(line, false);
        this.kept.delete(line.id);
        this.state.lines = this.state.lines.filter(entry => entry !== line);
    }

    /** A body's lines as its Items now stand: a claim holds while its quantity does, and what has gone stays to be seen. */
    #read(actor) {
        const held = this.state.lines.filter(line => line.source === actor.uuid);
        const lines = actor.items.filter(item => LootShare.listed(item) && (item.system.quantity !== 0))
            .sort(MGT2Helper.compareByName).map(item => {
                const was = held.find(line => line.item === item.id);
                if ( !was ) {
                    const line = LootShare.#lineOf(item);
                    // With the players looking, the referee reads a row before they do.
                    if ( line.implant || this.message ) this.kept.add(line.id);
                    return line;
                }
                const before = was.quantity;
                Object.assign(was, LootShare.#describe(item));
                const split = was.whole && was.claims.some(claim => claim.quantity !== was.quantity);
                // The players may claim past what there is: that is stale only once what there is has changed.
                const over = LootShare.contested(was) && (!this.message || (before !== was.quantity));
                if ( split || over ) this.#clear(was);
                return was;
            });
        const gone = held.filter(line => !actor.items.has(line.item));
        for ( const line of held ) if ( !lines.includes(line) && !gone.includes(line) ) this.#clear(line);
        const others = this.state.lines.filter(line => line.source !== actor.uuid);
        const before = this.state.lines.findIndex(line => line.source === actor.uuid);
        others.splice((before < 0) ? (others.findLastIndex(line => line.source) + 1) : before, 0, ...lines, ...gone);
        this.state.lines = others;
    }

    refresh() {
        const { state } = this;
        for ( const body of state.bodies ) {
            const actor = LootShare.docOf(body.uuid);
            if ( !actor ) continue;
            this.#read(actor);
            body.unseen = LootShare.#hidden(actor);
        }
        if ( (state.remainder !== NEW_STASH) && !LootShare.docOf(state.remainder) ) state.remainder = null;
        for ( const one of [...state.bodies, ...state.roster] ) one.img = this.#picture(one.uuid ?? one.actor);
    }

    even() {
        const { roster, credits } = this.state;
        const { amounts } = CreditSplit.allocate(roster.map(() => 1 / roster.length), credits);
        roster.forEach((one, index) => { one.share = amounts[index]; });
    }

    /**
     * What a cell holds after one press: a thing that moves whole is taken or given back, a stack counts up and clears.
     * @param {boolean} [options.rest]    Everything that remains, at once
     * @param {boolean} [options.clash]   A player may ask for what another has already asked for
     */
    static next(line, actor, { rest = false, clash = false } = {}) {
        const own = line.claims.find(claim => claim.actor === actor)?.quantity ?? 0;
        if ( line.whole || (line.quantity === 1) ) return own ? 0 : line.quantity;
        const free = Math.max(0, line.quantity - LootShare.taken(line) + own);
        if ( rest ) return (own === free) ? 0 : free;
        return (own < (clash ? line.quantity : free)) ? (own + 1) : 0;
    }

    /** Writes one claim, zero taking it away. A roll that had settled the row settles it no longer. */
    static #claim(line, actor, quantity) {
        const held = line.claims.find(claim => claim.actor === actor);
        if ( !quantity ) line.claims = line.claims.filter(claim => claim !== held);
        else if ( held ) held.quantity = quantity;
        else line.claims.push({ actor, quantity });
        line.rolls = [];
    }

    /** The same by the referee: whoever's pick changes under them has to say again that they are ready. */
    #set(line, actor, quantity) {
        const own = line.claims.find(claim => claim.actor === actor)?.quantity ?? 0;
        if ( own === quantity ) return;
        LootShare.#claim(line, actor, quantity);
        const one = this.state.roster.find(entry => entry.actor === actor);
        if ( one ) one.ready = false;
    }

    #clear(line) {
        for ( const { actor } of [...line.claims] ) this.#set(line, actor, 0);
    }

    clearAll() {
        for ( const line of this.state.lines ) this.#clear(line);
    }

    give(line, actor, rest = false) {
        if ( !line.whole && (line.quantity > 1) ) return this.#set(line, actor, LootShare.next(line, actor, { rest }));
        const only = (line.claims.length === 1) && (line.claims[0].actor === actor);
        for ( const claim of [...line.claims] ) if ( only || (claim.actor !== actor) ) this.#set(line, claim.actor, 0);
        if ( !only ) this.#set(line, actor, line.quantity);
    }

    offer(line, offered) {
        if ( !offered ) {
            this.kept.add(line.id);
            return this.#clear(line);
        }
        // There is something new to look at, so nobody is ready any more.
        if ( this.kept.delete(line.id) && this.message ) for ( const one of this.state.roster ) one.ready = false;
    }

    /** Settles a contested row: 2D each, ties rolled again, the highest served first. */
    async roll(line) {
        if ( !LootShare.contested(line) ) return;
        const scores = line.claims.map(claim => ({ ...claim, totals: [] }));
        const rolls = [];
        const tied = () => scores.filter(one => scores.some(other => (other !== one) && (`${other.totals}` === `${one.totals}`)));
        for ( let again = scores, round = 0; again.length && (round < 20); again = tied(), round++ ) {
            for ( const one of again ) {
                const roll = await new Roll("2d6").evaluate();
                rolls.push(roll);
                one.totals.push(roll.total);
            }
        }
        const beats = (a, b) => b.totals.reduce((order, total, i) => order || (total - (a.totals[i] ?? 0)), 0);
        let left = line.quantity;
        for ( const one of [...scores].sort(beats) ) {
            const won = Math.min(one.quantity, left);
            this.#set(line, one.actor, won);
            left -= won;
        }
        line.rolls = scores.map(({ actor, totals }) => ({ actor, totals }));
        await getDocumentClass("ChatMessage").create({ author: game.user.id, speaker: { alias: game.user.name }, rolls,
            content: await renderRollCard({ rollTypeName: loc("RollForIt"), rollObjectName: line.name,
                lines: [LootShare.rolled(line, this.state.roster),
                    say("RollWon", { name: LootShare.#names(line.claims, this.state.roster).join(", ") })] }) });
    }

    static #names(entries, roster) {
        const people = LootShare.faces(roster);
        return entries.map(entry => people.find(one => one.actor === entry.actor)?.label ?? "");
    }

    static rolled(line, roster) {
        const names = LootShare.#names(line.rolls, roster);
        return line.rolls.map((one, i) => `${names[i]} ${one.totals.join(", ")}`).join(" · ");
    }

    /** What stops the validation, in the order a referee would fix it; empty when nothing does. */
    problem() {
        const { state } = this;
        const { lines } = this.offered;
        if ( !state.bodies.length ) return loc("Errors.NoBody");
        if ( !state.roster.length ) return loc("Errors.NoRoster");
        const gone = lines.find(line => !LootShare.itemOf(line));
        if ( gone ) return say("Errors.Gone", { name: gone.name });
        const lost = state.roster.find(one => !LootShare.docOf(one.actor));
        if ( lost ) return say("Errors.Lost", { name: lost.name });
        const fight = lines.find(line => LootShare.contested(line));
        if ( fight ) return say("Errors.Contested", { name: fight.name });
        const given = state.roster.reduce((sum, one) => sum + one.share, 0);
        if ( given !== state.credits ) {
            return say("Errors.Shares", { given: MGT2Helper.credits(given), total: MGT2Helper.credits(state.credits) });
        }
        const moves = lines.some(line => line.claims.length || state.remainder);
        return (moves || state.credits) ? "" : loc("Errors.Nothing");
    }

    get unopenable() {
        const why = this.problem();
        if ( why !== loc("Errors.Nothing") ) return why;
        return this.offered.lines.length ? "" : loc("Errors.NothingOffered");
    }

    /** The one way this state becomes the message: what is not listed here reaches nobody. */
    #public() {
        const { state } = this;
        const { lines } = this.offered;
        const shared = new Set(state.roster.map(one => one.actor));
        const bodies = state.bodies.filter(body => lines.some(line => line.source === body.uuid));
        return {
            state: state.state, stopped: state.stopped, auto: state.auto, credits: state.credits,
            bodies: bodies.map(({ id, name, img, unseen }) => ({ id, unseen, name: unseen ? "" : name, img: unseen ? "" : img })),
            roster: state.roster.map(({ actor, name, img, ready, share }) => ({ actor, name, img, ready, share })),
            lines: lines.map(line => ({
                id: line.id, body: bodies.find(body => body.uuid === line.source)?.id ?? null,
                name: line.name, quantity: line.quantity, weight: line.weight, whole: line.whole, locked: line.locked,
                implant: line.implant, gone: (state.state === "open") && !LootShare.itemOf(line),
                claims: line.claims.filter(claim => shared.has(claim.actor)).map(({ actor, quantity }) => ({ actor, quantity })),
                rolls: line.rolls
            }))
        };
    }

    /** The message read as a state, for whoever holds nothing more. @returns {LootState} */
    static told(system) {
        return { ...system, remainder: null,
            bodies: system.bodies.map(body => LootShare.publicBody({ ...body, uuid: body.id })),
            lines: system.lines.map(line => ({ ...line, source: line.body, find: line.body ? null : line.id })) };
    }

    sync() {
        const system = (this.applying || this.#writing) ? null : this.card?.system.toObject();
        if ( !system ) return;
        if ( this.held ) this.#adopt(system);
        else Object.assign(this, { state: LootShare.told(system), kept: new Set() }).#whole = false;
    }

    #adopt(told = this.card?.system.toObject()) {
        const { state } = this;
        if ( !told || CLOSED.includes(state.state) ) return;
        // Over for the table, whoever ended it, it is over here: the ledger may be older.
        if ( CLOSED.includes(told.state) ) {
            Object.assign(state, { state: told.state, stopped: told.stopped });
            return void this.#store();
        }
        if ( state.state !== "open" ) return;
        for ( const line of state.lines ) {
            const seen = told.lines.find(entry => entry.id === line.id);
            line.claims = seen?.claims ?? [];
            line.rolls = seen?.rolls ?? [];
        }
        for ( const one of state.roster ) one.ready = told.roster.find(entry => entry.actor === one.actor)?.ready ?? false;
    }

    /**
     * One write at a time: two claims landing together would each write over the other's array.
     * @param {Function} [after]   Comes before whatever is next in the lane, and the caller does not wait for it
     */
    static #queue(work, after = () => {}) {
        const run = LootShare.#lane.then(work);
        LootShare.#lane = run.then(after).catch(() => null);
        return run;
    }

    /** Changes the state, then tells the players. @returns {Promise<boolean>}   Whether it could still be changed */
    async write(change = () => {}) {
        if ( !this.message ) {
            if ( this.#live ) await change();
            return this.#live;
        }
        return LootShare.#queue(async () => {
            this.#adopt();
            if ( !this.#live ) return false;
            this.refresh();
            this.#writing = true;
            try {
                await change();
                this.#askAgain();
                await this.#publish();
            } finally { this.#writing = false; }
            await this.#settle();
            return true;
        });
    }

    /** Whoever is ready agreed to a sum and to a share of it: either one changed, everybody is asked again. */
    #askAgain() {
        const { credits, roster } = this.card?.system ?? this.state;
        const was = new Map(roster.map(one => [one.actor, one.share]));
        if ( (credits === this.state.credits) && this.state.roster.every(one => (was.get(one.actor) ?? one.share) === one.share) ) return;
        for ( const one of this.state.roster ) one.ready = false;
    }

    /** A tab replaced while it hung stops at its next write. ⚠ Its own copies read as they were: a move asks the server. */
    async #fence() {
        if ( !this.held ) throw new LootError(loc("State.tab"));
        const Message = getDocumentClass("ChatMessage");
        const asked = Boolean(this.#stamp && this.message);
        const [told] = asked ? await Message.database.get(Message, { query: { _id: this.message } }) : [this.card];
        if ( asked && !told ) throw new LootError(loc("Errors.Deleted"));
        if ( told && CLOSED.includes(told.system.state) ) {
            this.#adopt(told.system.toObject());
            throw new LootError(loc("Errors.Over"));
        }
        if ( asked && this.message && (told?._stats.modifiedTime !== this.#stamp) ) throw new LootError(loc("State.tab"));
    }

    async #publish() {
        await this.#fence();
        // ⚠ Dropped first, a reload in between would leave the message moving for good and no card.
        const over = this.state.state === "applied";
        if ( !over ) await this.#store();
        await this.card?.update({ system: this.#public() });
        if ( this.#stamp !== undefined ) this.#stamp = this.card?._stats.modifiedTime ?? null;
        if ( over ) await this.#store();
    }

    static #key(id) {
        return `${game.world.id}.${id}`;
    }

    static #ledger() {
        return foundry.utils.deepClone(game.settings.get("mgt2", LEDGER_SETTING) ?? {});
    }

    /** Written before every message: what a reload needs and no player may read. */
    async #store(drop = CLOSED.includes(this.state.state)) {
        if ( !this.message || !this.held ) return;
        const ledger = LootShare.#ledger();
        if ( drop ) delete ledger[LootShare.#key(this.message)];
        else ledger[LootShare.#key(this.message)] = { state: this.state, kept: [...this.kept] };
        await game.settings.set("mgt2", LEDGER_SETTING, ledger);
    }

    /** The split behind a message, as much of it as this tab may know. @returns {LootShare} */
    static of(card) {
        const share = LootShare.#shares.get(card.id) ?? new LootShare();
        if ( share.message ) return share.#load();
        share.message = card.id;
        share.#whole = false;
        LootShare.#shares.set(card.id, share);
        return share.#load();
    }

    /** Takes up what the ledger says, once: from then on the state is this tab's own. */
    #load() {
        if ( this.#whole ) return this;
        const closed = !this.card || CLOSED.includes(this.card.system.state);
        const entry = (LootSeat.held && !closed) ? LootShare.#ledger()[LootShare.#key(this.message)] : null;
        if ( !entry ) {
            this.sync();
            return this;
        }
        this.state = entry.state;
        this.kept = new Set(entry.kept);
        this.#whole = true;
        for ( const one of [...this.state.bodies, ...this.state.roster] ) {
            const actor = LootShare.docOf(one.uuid ?? one.actor);
            if ( actor ) this.#paint(actor, actor.token ?? actor.prototypeToken);
        }
        return this;
    }

    async open() {
        if ( !this.held ) throw new LootError(loc("State.tab"));
        this.refresh();
        const why = this.unopenable;
        if ( why ) throw new LootError(why);
        const card = await getDocumentClass("ChatMessage").create({ author: game.user.id, type: LOOT,
            speaker: { alias: game.user.name }, content: `<p>${loc("Card.Open")}</p>`, system: this.#public() });
        if ( !card ) throw new LootError(loc("Errors.CardRefused"));
        this.message = card.id;
        LootShare.#shares.set(card.id, this);
        await this.#store();
    }

    /** Everyone with a player here is ready, and somebody is. Whoever nobody answers for is not waited for. */
    get #unanimous() {
        const asked = this.state.roster.filter(one => LootShare.played(one.actor));
        return (asked.length > 0) && asked.every(one => one.ready);
    }

    /** Validates by itself when asked to. Read after a write and never on a disconnection, which is nobody's answer. */
    async #settle() {
        if ( this.typing || !this.state.auto || !this.#live || !this.#unanimous || this.problem() ) return;
        await this.#apply();
    }

    /** The move belongs to the state and not to the window: closing it stops nothing. */
    async apply() {
        if ( this.busy || !this.held || CLOSED.includes(this.state.state) ) return;
        this.#pressed = true;
        this.draw();
        await (this.message ? LootShare.#queue(() => this.#apply()) : this.#apply());
    }

    async #apply() {
        const { state } = this;
        this.applying = true;
        this.#stamp = this.message ? (this.card?._stats.modifiedTime ?? null) : undefined;
        let share = null;
        let was = null;
        try {
            this.#adopt();
            if ( CLOSED.includes(state.state) ) throw new LootError(loc("Errors.Over"));
            if ( state.state === "open" ) {
                this.refresh();
                const why = this.problem();
                if ( why ) throw new LootError(why);
                was = { remainder: state.remainder, claims: state.lines.map(line => [line, [...line.claims]]) };
            }
            // Its people and its lines are this state's own objects, so every mark lands in both.
            share = this.offered;
            await LootScreen.move(share, async () => {
                Object.assign(state, { state: share.state, remainder: share.remainder });
                await this.#publish();
                was = null;
                await this.draw();
                if ( share.state !== "applied" ) await this.#fence();
            });
        } catch ( err ) {
            LootShare.report(err);
            if ( was && share ) await this.#reopen(share, was).catch(LootShare.report);
        }
        this.#stamp = undefined;
        this.applying = this.#pressed = false;
        // Half done, the window comes back if it was closed: only it can resume.
        if ( this.held && this.halted ) await LootScreen.show(this);
        else await this.draw();
    }

    /** Refused at its first save, the move changed this tab alone: the split is open again, its new stash gone. */
    async #reopen(share, { remainder, claims }) {
        const made = (remainder === NEW_STASH) && (share.remainder !== NEW_STASH) && LootShare.docOf(share.remainder);
        if ( made && !made.items.size ) await made.delete();
        if ( (this.state.state !== "applying") || (this.card && (this.card.system.state !== "open")) ) return;
        Object.assign(this.state, { state: "open", remainder });
        for ( const [line, held] of claims ) line.claims = held;
        await this.#store();
    }

    draw() {
        return this.app?.rendered ? this.app.render() : null;
    }

    /** What was foreseen is said in its own words; the rest is the console's, and the referee is told only that. */
    static report(err) {
        const known = err instanceof LootError;
        if ( !known ) console.error("mgt2 | the loot could not be shared out", err);
        ui.notifications.error(known ? err.message : loc("Errors.Failed"));
    }

    /** Takes the split back, or with `stopped` ends one cut off on the way: what the referee was asked, or nothing. */
    async withdraw(stopped = false) {
        const end = async () => {
            this.sync();
            if ( !LootSeat.held || (this.state.state !== (stopped ? "applying" : "open")) ) return;
            Object.assign(this.state, { state: "withdrawn", stopped });
            if ( this.held ) await this.#publish();
            else await this.card?.update({ system: { state: "withdrawn", stopped } });
            if ( this.held && stopped ) await LootScreen.post(this.offered);
            await this.draw();
        };
        return this.message ? LootShare.#queue(end) : end();
    }

    /**
     * A player's request, checked again from the first word on the referee's client. It throws one of `REFUSALS`.
     * @param {number} request.quantity   The whole claim and not a step; for `ready`, 1 or 0
     * @param {object} context            `user` is the server's word for who asked
     */
    static async answer(request, context) {
        const { message, action, actor, line, quantity } = request ?? {};
        const user = context?.user;
        const refuse = (test, key = "Forged") => { if ( test ) throw new Error(key); };
        const card = game.messages.get(message);
        refuse((card?.type !== LOOT) || !user || (keeperOf(card)?.isSelf !== true));
        // The first answer is the one that counts, so a tab that writes nothing gives none. Nor does the opener's other browser.
        const open = card.system.state === "open";
        if ( !await LootSeat.answers() || (open && card.author?.isSelf && !LootShare.of(card).held) ) return new Promise(() => {});
        const share = LootShare.of(card);
        return LootShare.#queue(async () => {
            refuse(!game.messages.has(card.id), "Deleted");
            const { state, roster, lines } = card.system.toObject();
            refuse(state !== "open", "Over");
            const one = roster.find(entry => entry.actor === actor);
            refuse(!one || !LootShare.owns(actor, user) || !["claim", "release", "ready"].includes(action));
            if ( action === "ready" ) {
                refuse(![0, 1].includes(quantity));
                one.ready = quantity === 1;
            }
            else {
                const row = lines.find(entry => entry.id === line);
                refuse(!row || row.gone, "NoLine");
                const wanted = (action === "release") ? 0 : quantity;
                refuse((action === "claim") && (!Number.isInteger(wanted) || (wanted < 1) || (wanted > row.quantity)
                    || (row.whole && (wanted !== row.quantity))), "Amount");
                if ( (row.claims.find(claim => claim.actor === actor)?.quantity ?? 0) === wanted ) return true;
                const touched = [actor, ...row.claims.map(claim => claim.actor)];
                LootShare.#claim(row, actor, wanted);
                for ( const entry of roster ) if ( touched.includes(entry.actor) ) entry.ready = false;
            }
            await card.update({ system: { roster, lines } });
            return true;
        }, () => {
            // The move may outlast the query's patience.
            share.sync();
            return share.#settle().catch(LootShare.report);
        });
    }

    async ask(action, data) {
        const { card } = this;
        const keeper = keeperOf(card);
        if ( !card || !keeper ) return void ui.notifications.warn(loc("Errors.NoGM"));
        try {
            await keeper.query(LOOT_QUERY, { message: card.id, action, ...data }, { timeout: LOOT_TIMEOUT });
        } catch ( err ) {
            ui.notifications.warn(loc(`Errors.${REFUSALS.includes(err.message) ? err.message : "NoAnswer"}`));
        }
    }

    /** The query, and what the world does to an open split while nobody writes in it. */
    static register() {
        CONFIG.queries[LOOT_QUERY] = LootShare.answer;

        const later = new Set();
        const flush = foundry.utils.debounce(() => {
            const shares = [...later];
            later.clear();
            // What the players do not see changes no message, so the window is drawn here.
            for ( const share of shares ) share.write().then(() => share.draw()).catch(LootShare.report);
        }, 100);
        const touched = test => {
            for ( const share of LootShare.#shares.values() ) {
                if ( share.canEdit && share.state.bodies.some(body => test(body.uuid)) ) later.add(share);
            }
            if ( later.size ) flush();
        };
        for ( const event of ["createItem", "updateItem", "deleteItem"] ) {
            Hooks.on(event, item => item.parent && touched(uuid => uuid === item.parent.uuid));
        }
        Hooks.on("updateToken", (token, changed) => ("hidden" in changed) && touched(uuid => uuid === token.actor?.uuid));
        Hooks.on("deleteToken", token => touched(uuid => uuid.startsWith(`${token.uuid}.`)));
        Hooks.on("deleteActor", actor => touched(uuid => uuid === actor.uuid));

        Hooks.on("deleteChatMessage", card => {
            const share = LootShare.#shares.get(card.id);
            LootShare.#shares.delete(card.id);
            if ( !share?.held ) return;
            share.#store(true);
            share.message = null;
        });

        Hooks.once("ready", () => game.user.isGM && LootSeat.contend(LootShare.#seated));
    }

    /** This tab has just taken the splits over, or lost them. One cut off comes back by itself, one open waits behind its card. */
    static #seated() {
        if ( !LootSeat.held ) for ( const share of LootShare.#shares.values() ) share.#whole = false;
        else {
            const ledger = LootShare.#ledger();
            const mine = Object.keys(ledger).filter(key => key.startsWith(`${game.world.id}.`));
            const cardOf = key => game.messages.get(key.split(".").at(-1));
            const over = mine.filter(key => CLOSED.includes(cardOf(key)?.system.state ?? "applied"));
            for ( const key of over ) delete ledger[key];
            if ( over.length ) game.settings.set("mgt2", LEDGER_SETTING, ledger);
            for ( const key of mine.filter(entry => !over.includes(entry)) ) {
                const share = LootShare.of(cardOf(key));
                if ( share.halted ) LootScreen.show(share);
                else share.write().catch(LootShare.report);
            }
        }
        LootScreen.refresh();
    }
}
