import { CreditSplit } from "./credit-split.js";
import { MGT2Helper } from "./helper.js";
import { copyItemWithContents } from "./item.js";
import { LootSeat } from "./loot-seat.js";
import { isToken, keeperOf, LOOT, LootError, LootShare, NEW_STASH } from "./loot-share.js";
import { Rules } from "./rules.js";
import { MGT2Screen } from "./screens.js";

const { ApplicationV2, DialogV2, HandlebarsApplicationMixin } = foundry.applications.api;
const { DragDrop } = foundry.applications.ux;

const TEMPLATES = "systems/mgt2/templates";
const FACE = `${TEMPLATES}/loot-face.html`;

/** What each side of the window takes, tested AFTER the uuid resolves. */
const ACCEPTS = Object.freeze({
    bodies: "Actor.npc Token.npc",
    roster: "Actor.character Token.character Actor.spacecraft Token.spacecraft"
});

/** @import { LootState } from "./loot-share.js" */

/**
 * The loot screen: the bodies searched, the Travellers who share, one grid between them. The referee drives every
 * column; a player opens it from the card in chat and drives their own.
 * @extends {ApplicationV2}
 */
export class LootScreen extends MGT2Screen(HandlebarsApplicationMixin(ApplicationV2)) {

    /** @inheritDoc */
    static DEFAULT_OPTIONS = {
        classes: ["mgt2", "lootshare"],
        position: { width: 780, height: 640 },
        window: { resizable: true, icon: "fa-solid fa-sack", title: "MGT2.Loot.Title" },
        actions: {
            pick: LootScreen.#onPick,
            offer: LootScreen.#onOffer,
            offerAll: LootScreen.#onOfferAll,
            addSelected: LootScreen.#onAddSelected,
            removePerson: LootScreen.#onRemovePerson,
            removeFind: LootScreen.#onRemoveFind,
            evenShares: LootScreen.#onEvenShares,
            auto: LootScreen.#onAuto,
            roll: LootScreen.#onRoll,
            openToPlayers: LootScreen.#onOpenToPlayers,
            ready: LootScreen.#onReady,
            withdraw: LootScreen.#onWithdraw,
            validate: LootScreen.#onValidate
        }
    };

    /** @inheritDoc */
    static PARTS = {
        bodies: { template: `${TEMPLATES}/loot.html`, templates: [FACE] },
        who: { template: `${TEMPLATES}/loot-who.html` },
        roster: { template: `${TEMPLATES}/loot-roster.html`, templates: [FACE], scrollable: [""] },
        foot: { template: `${TEMPLATES}/loot-foot.html` }
    };

    /**
     * @param {string[]} [seed.bodies]   Actor uuids to search; the selected tokens by default
     * @param {string[]} [seed.actors]   Actor uuids to share with; the selected Travellers, else the party
     * @returns {Promise<LootScreen|null>}
     */
    static async open({ bodies, actors } = {}) {
        if ( !game.user.isGM ) {
            LootScreen.#warn("GMOnly");
            return null;
        }
        const resolve = uuids => Promise.all(uuids.map(uuid => CreditSplit.resolve(uuid)));
        const share = new LootShare();
        const selected = LootScreen.#selected("character");
        for ( const doc of bodies ? await resolve(bodies) : LootScreen.#selected("npc") ) share.addBody(doc);
        share.addTravellers(actors ? await resolve(actors) : (selected.length ? selected : CreditSplit.partyActors()));
        return LootScreen.show(share);
    }

    /** The window on one message, for whoever presses its card. @returns {Promise<LootScreen>} */
    static async follow(card) {
        const app = [...foundry.applications.instances.values()]
            .find(one => (one instanceof LootScreen) && (one.#share.message === card.id));
        if ( !app ) return LootScreen.show(LootShare.of(card));
        if ( app.minimized ) await app.maximize();
        app.bringToFront();
        return app;
    }

    static async show(share) {
        const app = share.app ?? new LootScreen({ share });
        await app.render({ force: true });
        return app;
    }

    constructor({ share = new LootShare(), ...options } = {}) {
        super({ ...options, id: `mgt2-loot-${foundry.utils.randomID()}` });
        this.#share = share;
        share.app = this;
    }

    /** @type {LootShare} */
    #share;

    /** Who will choose, until the split is opened. @type {"referee"|"players"} */
    #mode = "referee";

    #said = "";

    /** @type {boolean} */
    get canEdit() {
        return this.#share.canEdit;
    }

    /** The share as everyone may know it: the lines kept back are absent. @type {LootState} */
    get offered() {
        return this.#share.offered;
    }

    /** @inheritDoc */
    _canRender(options) {
        if ( !game.user.isGM && !this.#share.message ) return false;
        return super._canRender(options);
    }

    /** The card gone, its window goes too, except one half way through: that one is still the referee's to finish. */
    get closesOn() {
        const { held, state } = this.#share;
        return (held && (state.state === "applying")) ? []
            : [...this.#registered].filter(doc => doc.documentName === "ChatMessage");
    }

    /** @inheritDoc */
    async _prepareContext(options) {
        const context = await super._prepareContext(options);
        const share = this.#share;
        if ( share.message ) share.sync();
        else if ( this.canEdit ) share.refresh();

        const { state, kept } = share;
        const edit = this.canEdit;
        const open = state.state === "open";
        const players = Boolean(share.message) || (this.#mode === "players");
        const keeper = share.message ? keeperOf(share.card) : null;
        // Only the holder knows what has arrived half way: to anyone else the loads are what the sheets say.
        const settled = !open && !(share.held && (state.state === "applying"));
        const seat = { edit, open, players, keeper, settled, several: state.bodies.length > 1 };
        seat.bodies = LootShare.faces(state.bodies.map(body => this.#drawable(body))).map(body => {
            const actor = share.held ? LootShare.docOf(body.uuid) : null;
            const count = state.lines.filter(line => line.source === body.uuid).length;
            return { ...body, count, gone: open && share.held && !actor, unlinked: actor?.isToken === true,
                counted: `${body.label}, ${MGT2Helper.plural("MGT2.Loot.Objects", count)}` };
        });
        seat.roster = this.#travellers(seat);
        const lines = state.lines.map(line => this.#row(line, seat));
        const live = lines.filter(line => !line.gone);
        return Object.assign(context, seat, this.#foot(seat), {
            rootId: this.id,
            lines,
            gm: game.user.isGM,
            accepts: { ...ACCEPTS, finds: LootScreen.#findTypes() },
            lead: seat.several ? 4 : 3,
            wide: (seat.several ? 4 : 3) + seat.roster.length + (game.user.isGM ? 1 : 0) + (edit ? 1 : 0),
            offeredAll: (live.length > 0) && live.every(line => !kept.has(line.id)),
            unlinked: open ? seat.bodies.filter(body => body.unlinked).length : 0,
            sum: state.credits,
            auto: state.auto,
            fixed: !edit || Boolean(share.message),
            choosing: Boolean(share.message) && open,
            stashes: LootScreen.#stashes(state.remainder)
        });
    }

    #drawable(one) {
        return this.#share.broken.has(one.img) ? { ...one, img: "" } : one;
    }

    /** The heads of the columns, each with the load it would carry past the validation. */
    #travellers({ open, settled }) {
        const limited = Rules.on("encumbrance");
        const { state } = this.#share;
        return LootShare.faces(state.roster.map(one => this.#drawable(one))).map((one, index) => {
            const actor = LootShare.docOf(one.actor);
            const { weight = 0, encumbrance } = actor?.system.inventory ?? {};
            const taken = state.lines.flatMap(line => line.claims
                .filter(claim => (claim.actor === one.actor) && !claim.done && !settled)
                .map(claim => line.whole ? line.weight : (line.weight * claim.quantity)));
            const load = MGT2Helper.roundWeight(taken.reduce((sum, mass) => sum + mass, weight));
            const limit = encumbrance?.normal ?? 0;
            // What somebody carries is on their sheet, for those who may read it.
            const known = actor?.testUserPermission(game.user, "OBSERVER") === true;
            const ready = LootShare.readiness(one);
            return { ...one, index, key: one.actor.replaceAll(".", "-"), lost: open && !actor,
                mine: !game.user.isGM && LootShare.owns(one.actor),
                at: ready, said: game.i18n.localize(`MGT2.Loot.Ready.${ready}`),
                load: !known ? "—" : limited ? `${load}/${limit}` : String(load), heavy: known && limited && (load > limit) };
        });
    }

    #row(line, { bodies, roster, several, open, edit, players, keeper }) {
        const { held, kept, message } = this.#share;
        const back = kept.has(line.id);
        const gone = open && (held ? !LootShare.itemOf(line) : line.gone);
        const spent = LootShare.taken(line) >= line.quantity;
        const single = line.whole || (line.quantity === 1);
        const fight = open && !back && LootShare.contested(line);
        const note = gone ? "Gone" : line.locked ? "Locked" : line.find ? "Find" : line.implant ? "Implant" : "";
        return { ...line, kept: back, gone, fight,
            from: several ? bodies.find(body => body.uuid === line.source) : null,
            note: note ? `MGT2.Loot.Note.${note}` : "",
            mass: line.weight ? MGT2Helper.formatWeight(line.weight) : "",
            cells: roster.map(one => {
                const n = line.claims.find(claim => claim.actor === one.actor)?.quantity ?? 0;
                const live = edit ? ((!players || Boolean(message)) && !one.lost && (single || !spent || (n > 0)))
                    : (open && one.mine && Boolean(keeper));
                return { actor: one.actor, key: one.key, n, single, hidden: back || gone, dead: !live,
                    hint: live && !single,
                    label: game.i18n.format("MGT2.Loot.Cell", { name: one.label, item: line.name, n, quantity: line.quantity }) };
            }) };
    }

    /** The last line of the window: what is awaited, and the presses this seat has. */
    #foot({ edit, open, players, keeper, roster }) {
        const share = this.#share;
        const { state } = share;
        const loc = key => game.i18n.localize(`MGT2.Loot.${key}`);
        const { busy } = share;
        const press = (label, dead = false) => ({ label: loc(label), dead });
        const at = share.halted ? "halted" : busy ? "applying" : state.stopped ? "stopped" : state.state;
        const said = { why: loc(`State.${at}`), bad: false };
        if ( ["applied", "withdrawn"].includes(state.state) ) return said;

        if ( !game.user.isGM ) {
            if ( !open ) return { ...said, why: loc("State.moving") };
            const mine = roster.filter(one => one.mine);
            const ready = mine.every(one => one.ready);
            const wanted = state.lines.some(line => LootShare.contested(line)
                && line.claims.some(claim => mine.some(one => one.actor === claim.actor)));
            return { bad: !keeper || wanted,
                why: loc(!keeper ? "Errors.NoGM" : wanted ? "State.wanted" : ready ? "State.ready" : "State.choosing"),
                press: { ready: press(ready ? "NotReady" : "IAmReady", !keeper) } };
        }
        if ( !share.held || !(edit || busy || share.halted) ) {
            if ( !LootSeat.held && (!keeper || keeper.isSelf) ) return { why: loc("State.tab"), bad: true };
            if ( keeper?.isSelf ) return { why: loc("State.elsewhere"), bad: true, press: { withdraw: press(open ? "Withdraw" : "Stop") } };
            return { ...said, why: game.i18n.format("MGT2.Loot.State.running", { name: keeper?.name ?? "" }) };
        }
        if ( share.halted ) return { ...said, bad: true, press: { withdraw: press("Stop"), validate: press("Resume") } };
        if ( !share.message && players ) {
            const why = busy ? "" : share.unopenable;
            return { why: why || loc("State.draft"), bad: Boolean(why), press: { open: press("OpenToPlayers", busy || Boolean(why)) } };
        }
        const why = busy ? "" : share.problem();
        const waiting = share.message && !busy && (!why || (why === loc("Errors.Nothing")));
        return { why: waiting ? LootShare.readyCount(state.roster) : (why || said.why), bad: Boolean(why) && !waiting,
            press: { withdraw: (share.message && !busy) ? press("Withdraw") : null, validate: press("Apply", busy || Boolean(why)) } };
    }

    /** The stashes the remainder may go to, the one the validation creates first. */
    static #stashes(chosen) {
        const held = game.actors.filter(actor => actor.type === "stash").sort(MGT2Helper.compareByName);
        return [{ value: NEW_STASH, label: game.i18n.localize("MGT2.Loot.RemainderStash") },
            ...held.map(actor => ({ value: actor.uuid, label: actor.name }))]
            .map(entry => ({ ...entry, selected: entry.value === chosen }));
    }

    /** The Item types that can be stored, as a drop zone names them. */
    static #findTypes() {
        return Object.entries(CONFIG.Item.dataModels).filter(([, model]) => model.schema?.has("container"))
            .map(([type]) => `Item.${type}`).join(" ");
    }

    /** @type {Set<Document>} */
    #registered = new Set();

    /** A document redraws what is in its `apps`, so every one this window reads holds it. */
    #register() {
        const { state, card } = this.#share;
        const wanted = new Set([card, ...[...state.bodies.map(body => body.uuid), ...state.roster.map(one => one.actor)]
            .map(uuid => LootShare.docOf(uuid))].filter(Boolean));
        for ( const doc of this.#registered ) if ( !wanted.has(doc) ) delete doc.apps[this.id];
        for ( const doc of wanted ) doc.apps[this.id] = this;
        this.#registered = wanted;
    }

    /** @type {number|null} */
    #hook = null;

    /** @inheritDoc */
    _tearDown(options) {
        super._tearDown(options);
        Hooks.off("deleteToken", this.#hook);
        this.#hook = null;
        for ( const doc of this.#registered ) delete doc.apps[this.id];
        this.#registered = new Set();
    }

    /** Shift held as a key is pressed on a cell: the click that follows may not say so. */
    #shift = false;

    /** The frame outlives every re-render, so these bind once. @inheritDoc */
    _attachFrameListeners() {
        super._attachFrameListeners();
        this.element.addEventListener("input", this.#onField.bind(this));
        // An `error` does not bubble, hence the capture.
        this.element.addEventListener("error", event => {
            const src = event.target.getAttribute?.("src");
            if ( !src || this.#share.broken.has(src) ) return;
            this.#share.broken.add(src);
            this.render();
        }, true);
        this.element.addEventListener("keydown", event => {
            if ( ["Enter", " "].includes(event.key) ) this.#shift = event.shiftKey;
        });
        // Core shows a tooltip to the pointer alone, and here a tooltip is where a name is read.
        this.element.addEventListener("focusin", event => {
            if ( event.target.matches("[data-tooltip-text]:focus-visible") ) game.tooltip.activate(event.target);
        });
        this.element.addEventListener("focusout", () => game.tooltip.deactivate());
    }

    /** A claim arriving must not take the caret from a number being typed: the field itself is carried over. @inheritDoc */
    _preSyncPartState(partId, newElement, priorElement, state) {
        super._preSyncPartState(partId, newElement, priorElement, state);
        const typing = priorElement.querySelector('input[type="number"]:focus');
        if ( typing ) newElement.querySelector(`#${CSS.escape(typing.id)}`)?.replaceWith(typing);
    }

    /** @inheritDoc */
    async _onRender(context, options) {
        await super._onRender(context, options);
        this.#hook ??= Hooks.on("deleteToken", token => {
            if ( this.#share.state.bodies.some(body => body.uuid.startsWith(`${token.uuid}.`)) ) this.render();
        });
        this.#register();
        this.dragDrop.bind(this.element);
        // ⚠ Outside a form core keeps the keyboard: on a bare button Space unpauses the game and Tab changes token.
        for ( const stop of this.element.querySelectorAll(".window-content :is(button, [tabindex])") ) stop.dataset.keyboardFocus = "";
        const all = this.element.querySelector('[data-action="offerAll"]');
        if ( all ) all.indeterminate = !context.offeredAll && context.lines.some(line => !line.kept && !line.gone);
        // Filled after the insertion: a live region announces what changes in it, not what it arrives with.
        const said = this.element.querySelector(".said");
        if ( said ) said.textContent = context.open ? this.#said : "";
        if ( !game.user.isGM && context.open && !context.roster.some(one => one.mine) ) {
            LootScreen.#warn("Left");
            this.close();
        }
    }

    /** The typed values, patched in place: a field replaced mid-word loses the caret. */
    #onField(event) {
        const { field, actor } = event.target.dataset;
        if ( !field || !this.canEdit ) return;
        const share = this.#share;
        const { state } = share;
        const typed = () => Math.max(0, MGT2Helper.getIntegerFromInput(event.target.value));
        const shareOf = uuid => state.roster.find(one => one.actor === uuid);
        this.#said = "";
        if ( field === "mode" ) {
            this.#mode = event.target.value;
            share.clearAll();
            return void this.render();
        }
        if ( field === "remainder" ) state.remainder = event.target.value || null;
        else if ( field === "share" ) shareOf(actor).share = typed();
        else {
            state.credits = typed();
            share.even();
            for ( const cell of this.element.querySelectorAll('[data-field="share"]') ) {
                cell.value = shareOf(cell.dataset.actor).share;
            }
        }
        if ( share.message ) {
            share.typing = true;
            this.#tell();
        }
        this.render({ parts: ["foot"] });
    }

    /** What is typed reaches the players once the typing pauses. */
    #tell = foundry.utils.debounce(() => {
        this.#share.typing = false;
        this.#share.write().catch(LootShare.report);
    }, 400);

    #say(key, data) {
        this.#said = game.i18n.format(`MGT2.Loot.Said.${key}`, data);
    }

    static #warn(key, data = {}) {
        ui.notifications.warn(game.i18n.format(`MGT2.Loot.Errors.${key}`, data));
    }

    #line(target) {
        return this.#share.state.lines.find(line => line.id === target.closest("[data-line]")?.dataset.line);
    }

    /** One change by the referee. What the players do not see changes no message, so the window is drawn here. */
    async #write(change, parts) {
        const done = await this.#share.write(change).catch(LootShare.report);
        if ( done === false ) LootScreen.#warn("Over");
        if ( this.rendered ) await this.render(parts ? { parts } : {});
        return done === true;
    }

    /** A player's presses, one after the other: each counts from what the one before it left. */
    #presses = Promise.resolve();

    static #onPick(event, target) {
        const share = this.#share;
        const line = this.#line(target);
        const { actor } = target.dataset;
        const rest = event.shiftKey || ((event.detail === 0) && this.#shift);
        this.#shift = false;
        if ( !line || share.kept.has(line.id) ) return;
        this.#said = "";
        if ( this.canEdit ) return void this.#write(() => share.give(line, actor, rest), ["roster", "foot"]);
        if ( game.user.isGM || !LootShare.owns(actor) ) return;
        this.#presses = this.#presses.then(async () => {
            share.sync();
            const now = share.state.lines.find(one => one.id === line.id);
            if ( !now ) return LootScreen.#warn("NoLine");
            const quantity = LootShare.next(now, actor, { rest, clash: true });
            if ( !quantity && !now.claims.some(claim => claim.actor === actor) ) return LootScreen.#warn("NothingLeft", { name: now.name });
            await share.ask(quantity ? "claim" : "release", { actor, line: now.id, quantity });
        });
    }

    static #onReady() {
        const mine = this.#share.state.roster.filter(one => LootShare.owns(one.actor));
        const quantity = mine.every(one => one.ready) ? 0 : 1;
        this.#presses = this.#presses.then(async () => {
            for ( const { actor } of mine ) await this.#share.ask("ready", { actor, quantity });
        });
    }

    static #onOffer(event, target) {
        const line = this.#line(target);
        const { checked } = target;
        if ( this.canEdit && line ) this.#write(() => this.#share.offer(line, checked));
    }

    static #onOfferAll(event, target) {
        const { checked } = target;
        if ( this.canEdit ) this.#write(() => { for ( const line of this.#share.state.lines ) this.#share.offer(line, checked); });
    }

    static #onEvenShares() {
        if ( this.canEdit ) this.#write(() => this.#share.even(), ["roster", "foot"]);
    }

    static #onAuto(event, target) {
        const { checked } = target;
        if ( this.canEdit ) this.#write(() => { this.#share.state.auto = checked; });
    }

    static async #onRoll(event, target) {
        const line = this.#line(target);
        if ( this.canEdit && line ) await this.#write(() => this.#share.roll(line));
    }

    static async #onOpenToPlayers() {
        if ( !this.canEdit || this.#share.message ) return;
        try {
            await this.#share.open();
            this.#say("Opened");
        }
        catch ( err ) { LootShare.report(err); }
        await this.render();
    }

    static async #onWithdraw() {
        const share = this.#share;
        const stop = share.state.state === "applying";
        const content = !stop ? "Ask.Withdraw" : share.held ? "" : "Ask.StopBlind";
        const yes = await DialogV2.confirm({
            window: { title: game.i18n.localize(`MGT2.Loot.${stop ? "Stop" : "Withdraw"}`) },
            classes: ["mgt2"],
            content: content ? `<p>${game.i18n.localize(`MGT2.Loot.${content}`)}</p>` : LootScreen.#soFar(share.offered),
            rejectClose: false
        });
        if ( !yes ) return;
        try { await share.withdraw(stop); }
        catch ( err ) { LootShare.report(err); }
    }

    static #onValidate() {
        this.#said = "";
        return void this.#share.apply();
    }

    static #selected(type) {
        return (canvas?.tokens?.controlled ?? []).map(token => token.document).filter(token => token.actor?.type === type);
    }

    static #onAddSelected(event, target) {
        if ( !this.canEdit ) return;
        const bodies = target.dataset.side === "bodies";
        const tokens = LootScreen.#selected(bodies ? "npc" : "character");
        if ( !tokens.length ) return void LootScreen.#warn(bodies ? "NoneSelected" : "NoTravellerSelected");
        this.#welcome(tokens, bodies);
    }

    /** @param {boolean} bodies   Which side they join */
    async #welcome(asked, bodies) {
        const share = this.#share;
        let added = [];
        const done = await this.#write(() => {
            added = bodies ? asked.flatMap(doc => share.addBody(doc)) : share.addTravellers(asked);
            if ( added.length ) this.#say((bodies && share.message) ? "AddedBack" : "Added", { name: added.join(", ") });
        });
        if ( done && !added.length ) LootScreen.#warn("AlreadyHere", { name: [...new Set(asked.map(doc => doc.name))].join(", ") });
    }

    static async #onRemovePerson(event, target) {
        if ( !this.canEdit ) return;
        const { person } = target.dataset;
        const { state } = this.#share;
        const body = state.bodies.find(one => one.uuid === person);
        const one = body ?? state.roster.find(entry => entry.actor === person);
        if ( !one ) return;
        this.#say(body ? "BodyRemoved" : "TravellerRemoved", { name: one.name });
        await this.#write(() => this.#share.remove(person));
        // The control pressed goes with the picture, so the focus lands on the `+` beside it.
        this.element?.querySelector(`[data-action="addSelected"][data-side="${body ? "bodies" : "roster"}"]`)?.focus();
    }

    static #onRemoveFind(event, target) {
        const line = this.#line(target);
        if ( !this.canEdit || !line?.find ) return;
        this.#say("FindRemoved", { name: line.name });
        this.#write(() => this.#share.removeLine(line));
    }

    /** @type {DragDrop} */
    get dragDrop() {
        return this.#dragDrop ??= new DragDrop.implementation({
            dropSelector: ".window-content",
            permissions: { drop: () => game.user.isGM },
            callbacks: {
                dragover: () => this.#light(zone => this.canEdit && MGT2Helper.dropAccepted(zone)),
                dragleave: event => {
                    if ( !event.currentTarget.contains(event.relatedTarget) ) this.#light(() => false);
                },
                drop: this.#onDrop.bind(this)
            }
        });
    }

    /** @type {DragDrop|null} */
    #dragDrop = null;

    /** The whole window takes a drop, and the side that will have it lights up. */
    #light(test) {
        for ( const zone of this.element.querySelectorAll("[data-accept]") ) zone.classList.toggle("over", test(zone));
    }

    async #onDrop(event) {
        const data = MGT2Helper.getDataFromDropEvent(event);
        this.#light(() => false);
        const doc = data?.uuid ? await CreditSplit.resolve(data.uuid) : null;
        // Asked after the wait: the validation may have begun meanwhile.
        if ( !doc || !this.canEdit ) return;
        if ( doc.documentName === "Item" ) return this.#addFind(doc);
        const actor = isToken(doc) ? doc.actor : doc;
        const name = doc.name ?? "";
        if ( actor?.documentName !== "Actor" ) return LootScreen.#warn("Refused", { name });
        if ( actor.pack ) return LootScreen.#warn("Packed", { name });
        if ( ["npc", "character"].includes(actor.type) ) return this.#welcome([doc], actor.type === "npc");
        if ( actor.type !== "spacecraft" ) return LootScreen.#warn("Refused", { name });
        const crew = (await CreditSplit.crewOf(actor.uuid)).filter(one => (one.type === "character") && !one.pack);
        if ( !crew.length ) return LootScreen.#warn("NoCrew", { name });
        if ( this.canEdit ) await this.#welcome(crew, false);
    }

    /** An Item somebody holds would be there twice: a find comes off the sidebar or a compendium. */
    async #addFind(item) {
        if ( item.parent ) return LootScreen.#warn("Held", { name: item.name });
        if ( !LootShare.carried(item) ) return LootScreen.#warn("Refused", { name: item.name });
        const done = await this.#share.addFind(item).catch(LootShare.report);
        if ( done ) this.#say(this.#share.message ? "AddedBack" : "Added", { name: item.name });
        else if ( done === false ) LootScreen.#warn("Over");
        await this.render();
    }

    /**
     * The one move, for either mode: everything is checked before anything is written, every copy is made before
     * its original goes, and a state left at `applying` resumes past what is already done.
     * @param {LootState} state              Marked in place as it goes; holds no line that was kept back
     * @param {() => Promise<void>} [save]   Called whenever a mark has to outlive a failure
     * @returns {Promise<LootState>}
     * @throws {Error}   `state.state` tells a refusal, still `open`, from a halt
     */
    static move(state, save = async () => {}) {
        const run = LootScreen.#turn.then(() => LootScreen.#move(state, save));
        LootScreen.#turn = run.catch(() => null);
        return run;
    }

    /** The move before this one: two windows on one body would each copy what the other is about to take. */
    static #turn = Promise.resolve();

    static async #move(state, save) {
        if ( state.state === "applied" ) return state;
        const items = await LootScreen.#check(state);

        if ( state.state === "open" ) {
            const over = state.remainder ? state.lines.filter(line => LootShare.taken(line) < line.quantity) : [];
            if ( state.remainder === NEW_STASH ) state.remainder = over.length ? await LootScreen.#newStash() : null;
            for ( const line of over ) {
                line.claims.push({ actor: state.remainder, quantity: line.quantity - LootShare.taken(line) });
            }
            state.state = "applying";
            await save();
        }

        const moved = new Map();
        for ( const uuid of [...state.roster.map(one => one.actor), state.remainder] ) {
            if ( uuid ) await LootScreen.#give(state, uuid, items, moved, save);
        }
        for ( const { uuid } of state.bodies ) await LootScreen.#strip(state, uuid, items, moved, save);
        for ( const line of state.lines ) line.done = true;

        state.state = "applied";
        await save();
        await LootScreen.post(state);
        return state;
    }

    /** Re-reads every source and every recipient, and throws at the first that no longer holds. Writes nothing. */
    static async #check(state) {
        const refuse = (key, data = {}) => { throw new LootError(game.i18n.format(`MGT2.Loot.Errors.${key}`, data)); };
        if ( !state.bodies.length ) refuse("NoBody");
        if ( !state.roster.length ) refuse("NoRoster");
        const credits = value => MGT2Helper.credits(value);
        const given = state.roster.reduce((sum, one) => sum + one.share, 0);
        if ( given !== state.credits ) refuse("Shares", { given: credits(given), total: credits(state.credits) });

        const items = new Map();
        for ( const line of state.lines ) {
            const { name } = line;
            const taken = LootShare.taken(line);
            if ( taken > line.quantity ) refuse("Contested", { name });
            const item = line.source ? (await CreditSplit.resolve(line.source))?.items?.get(line.item)
                : await CreditSplit.resolve(line.find);
            if ( item ) items.set(line.id, item);
            // Resumed: once every copy is made, the original may be gone already.
            if ( (state.state === "applying") && line.claims.every(claim => claim.done) ) continue;
            if ( !item ) refuse("Gone", { name });
            if ( !line.source ) continue;
            if ( (item.system.quantity ?? 1) < line.quantity ) refuse("Short", { name });
            const divided = line.claims.some(claim => claim.quantity < line.quantity);
            if ( !LootShare.listed(item) || (divided && !LootShare.divisible(item)) ) refuse("Gone", { name });
        }

        for ( const one of state.roster ) {
            const actor = await CreditSplit.resolve(one.actor);
            if ( (actor?.type !== "character") || actor.pack ) refuse("Lost", { name: one.name });
        }
        if ( state.remainder && (state.remainder !== NEW_STASH) ) {
            const stash = await CreditSplit.resolve(state.remainder);
            if ( stash?.type !== "stash" ) refuse("NoStash");
        }
        return items;
    }

    /** A hook may refuse a write and throw nothing: the move halts there, and a resume tries again. */
    static #insist(done, name) {
        if ( !done ) throw new LootError(game.i18n.format("MGT2.Loot.Errors.Blocked", { name }));
    }

    /** @returns {Promise<string>}   Its uuid. A hook may refuse it, and nothing has moved yet. */
    static async #newStash() {
        const scene = canvas.scene?.name;
        const stash = await getDocumentClass("Actor").create({ type: "stash", name: scene
            ? game.i18n.format("MGT2.Loot.StashName", { scene }) : game.i18n.localize("MGT2.Loot.Open") });
        if ( !stash ) throw new LootError(game.i18n.localize("MGT2.Loot.Errors.StashRefused"));
        return stash.uuid;
    }

    /** Everything one recipient is owed: the copies in one write, then the purse as it stands at that moment. */
    static async #give(state, uuid, items, moved, save) {
        const actor = await CreditSplit.resolve(uuid);
        const one = state.roster.find(entry => entry.actor === uuid);
        const owed = [];
        const data = [];
        for ( const line of state.lines ) {
            const claim = line.claims.find(entry => (entry.actor === uuid) && !entry.done);
            if ( !claim ) continue;
            owed.push(claim);
            // The last run made this copy and failed before saying so.
            if ( claim.copy && actor.items.has(claim.copy) ) continue;
            const ids = new Set();
            const copies = await copyItemWithContents(items.get(line.id), "", 0, "", ids);
            if ( !line.whole ) copies[0].system.quantity = claim.quantity;
            claim.copy = copies[0]._id;
            moved.set(line.id, ids);
            data.push(...copies);
        }
        if ( data.length ) {
            await save();
            await actor.createEmbeddedDocuments("Item", data, { keepId: true });
            // ⚠ A hook may refuse an Item and throw nothing: what it let through is taken back.
            const made = data.map(entry => entry._id).filter(id => actor.items.has(id));
            if ( made.length < data.length ) {
                await actor.deleteEmbeddedDocuments("Item", made);
                throw new LootError(game.i18n.format("MGT2.Loot.Errors.NotTaken", { name: actor.name }));
            }
        }
        for ( const claim of owed ) claim.done = true;
        if ( one?.share && !one.paid ) {
            // As for a copy: a purse that already reads what the last run meant to leave has been paid.
            if ( actor.system.finance.credits !== one.purse ) {
                one.purse = actor.system.finance.credits + one.share;
                await save();
                await actor.update({ "system.finance.credits": one.purse });
                LootScreen.#insist(actor.system.finance.credits === one.purse, actor.name);
            }
            one.paid = true;
        }
        if ( owed.length || one?.share ) await save();
    }

    /** Takes off one body what has been copied: a stack is lowered, the rest goes with all that was copied with it. */
    static async #strip(state, uuid, items, moved, save) {
        const lines = state.lines.filter(line => (line.source === uuid) && !line.done && line.claims.length);
        const body = lines.length ? await CreditSplit.resolve(uuid) : null;
        if ( !body ) return;
        const updates = [];
        const ids = new Set();
        for ( const line of lines ) {
            const item = items.get(line.id);
            if ( !item || !body.items.has(item.id) ) continue;
            if ( !line.whole ) line.left ??= item.system.quantity - LootShare.taken(line);
            if ( line.left > 0 ) updates.push({ _id: item.id, "system.quantity": line.left });
            else {
                const tree = moved.get(line.id) ?? new Set();
                if ( !tree.size ) await copyItemWithContents(item, "", 0, "", tree);
                for ( const id of tree ) if ( body.items.has(id) ) ids.add(id);
            }
        }
        await save();
        if ( updates.length ) await body.updateEmbeddedDocuments("Item", updates);
        if ( ids.size ) await body.deleteEmbeddedDocuments("Item", [...ids]);
        LootScreen.#insist(updates.every(one => body.items.get(one._id)?.system.quantity === one["system.quantity"])
            && !body.items.some(item => ids.has(item.id)), body.name);
        for ( const line of lines ) line.done = true;
        await save();
    }

    /** What one person has received so far, finished or not. */
    static #received(state, uuid) {
        const actor = LootShare.docOf(uuid);
        const one = state.roster.find(entry => entry.actor === uuid);
        const paid = one?.paid || ((one?.purse !== undefined) && (actor?.system.finance.credits === one.purse));
        return { money: paid ? one.share : 0,
            items: state.lines.flatMap(line => line.claims.filter(claim => (claim.actor === uuid)
                && (claim.done || (claim.copy && actor?.items.has(claim.copy)))).map(claim => LootScreen.#named(line, claim.quantity))) };
    }

    static #named(line, n) {
        return (n > 1) ? `${line.name} ×${n}` : line.name;
    }

    /** What a split cut off has already done, for the referee about to leave it there. @returns {string}   HTML */
    static #soFar(state) {
        const { escapeHTML } = foundry.utils;
        const stash = LootShare.docOf(state.remainder);
        const moved = [...LootShare.faces(state.roster).map(one => [one.label, one.actor]), ...(stash ? [[stash.name, stash.uuid]] : [])]
            .map(([name, uuid]) => [name, LootScreen.#received(state, uuid)])
            .map(([name, { items, money }]) => [name, [...items, ...(money ? [`Cr${MGT2Helper.credits(money)}`] : [])]])
            .filter(([, got]) => got.length)
            .map(([name, got]) => `<li>${escapeHTML(`${name}: ${got.join(", ")}`)}</li>`).join("");
        // Copied and not yet taken off: until somebody deletes one, there are two.
        const twice = state.lines.filter(line => {
            const item = (line.source && !line.done) ? LootShare.itemOf(line) : null;
            return item && (item.system.quantity !== line.left) && line.claims.some(claim => claim.done
                || LootShare.docOf(claim.actor)?.items.has(claim.copy));
        }).map(line => line.name).join(", ");
        const loc = key => game.i18n.localize(`MGT2.Loot.Ask.${key}`);
        return `<p>${loc("Stop")}</p>${moved ? `<p>${loc("Moved")}</p><ul>${moved}</ul>` : `<p>${loc("NotMoved")}</p>`}`
            + (twice ? `<p>${escapeHTML(game.i18n.format("MGT2.Loot.Ask.Twice", { items: twice }))}</p>` : "");
    }

    /** The card, read by everyone: no line kept back ever reached `state`, and a case is its name alone. */
    static async post(state) {
        const shared = new Set(state.roster.map(one => one.actor));
        const left = state.lines.filter(line => line.source || state.remainder).map(line => [line, line.quantity - line.claims
            .filter(claim => shared.has(claim.actor)).reduce((sum, claim) => sum + claim.quantity, 0)]).filter(([, n]) => n > 0);
        const searched = state.bodies.filter(body => state.lines.some(line => line.source === body.uuid));
        const rows = LootShare.faces(state.roster).map(one => ({ ...one, ...LootScreen.#received(state, one.actor) }));
        const total = rows.reduce((sum, row) => sum + row.money, 0);
        const content = await foundry.applications.handlebars.renderTemplate(`${TEMPLATES}/chat/loot.html`, {
            title: game.i18n.localize(`MGT2.Loot.${state.stopped ? "Stopped" : "Applied"}`),
            bodies: LootShare.faces(searched.map(body => LootShare.publicBody(body))),
            total: total ? MGT2Helper.credits(total) : "",
            rows: rows.map(row => ({ ...row, money: row.money ? MGT2Helper.credits(row.money) : "", items: row.items.join(", ") })),
            rolls: state.lines.filter(line => line.rolls.length).map(line => ({ name: line.name, said: LootShare.rolled(line, state.roster) })),
            left: state.stopped ? game.i18n.localize("MGT2.Loot.Card.stopped")
                : game.i18n.format(`MGT2.Loot.Card.Left${state.remainder ? "Stash" : "Body"}`, {
                    items: left.map(([line, n]) => LootScreen.#named(line, n)).join(", ") || game.i18n.localize("MGT2.Loot.Card.NothingLeft") })
        });
        return getDocumentClass("ChatMessage").create({ author: game.user.id, speaker: { alias: game.user.name }, content });
    }

    /** Who is connected decides what a player may press and whom the split waits for, and no document says it changed. */
    static refresh() {
        for ( const card of game.messages ) if ( (card.type === LOOT) && (card.system.state === "open") ) ui.chat.updateMessage(card);
        for ( const app of foundry.applications.instances.values() ) {
            if ( app instanceof LootScreen ) app.render();
        }
    }
}

/** The referee's three doors: the token tools, an NPC's own sheet and the Actors directory. */
export function registerLoot() {
    LootShare.register();
    Hooks.on("userConnected", () => LootScreen.refresh());

    Hooks.on("getSceneControlButtons", controls => {
        const tools = controls.tokens?.tools;
        if ( !tools || !game.user.isGM ) return;
        tools.loot = {
            name: "loot",
            order: Math.max(...Object.values(tools).map(tool => tool.order ?? 0)) + 1,
            title: "MGT2.Loot.Title",
            icon: "fa-solid fa-sack",
            button: true,
            onChange: () => LootScreen.open()
        };
    });

    Hooks.on("getHeaderControlsActorSheetV2", (application, controls) => {
        const actor = application.document;
        if ( !game.user.isGM || (actor?.type !== "npc") || actor.pack ) return;
        controls.push({
            icon: "fa-solid fa-sack",
            label: "MGT2.Loot.Open",
            action: "mgt2Loot",
            onClick: () => LootScreen.open({ bodies: [actor.uuid] })
        });
    });

    Hooks.on("getActorContextOptions", (application, options) => {
        const actorOf = li => game.actors.get(li.closest("[data-entry-id]").dataset.entryId);
        options.push({
            label: "MGT2.Loot.Open",
            icon: '<i class="fa-solid fa-sack"></i>',
            visible: li => game.user.isGM && (application.collection === game.actors) && (actorOf(li)?.type === "npc"),
            onClick: (event, li) => LootScreen.open({ bodies: [actorOf(li).uuid] })
        });
    });
}
