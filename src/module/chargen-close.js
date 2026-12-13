import { BenefitPicker } from "./benefit-picker.js";
import { CHARGEN_SCOPE, Chargen, PACKAGE_TAKEN_KEY } from "./chargen.js";
import { Grants, MUSTER_TABLE } from "./chargen-grants.js";
import { Muster } from "./chargen-muster.js";
import { CreationOptions } from "./chargen-rolls.js";
import { CareerLibrary } from "./chargen-tables.js";
import { applyCell } from "./chargen-term.js";
import { MGT2 } from "./config.js";
import { MGT2Helper } from "./helper.js";
import { MGT2Screen } from "./screens.js";
import { resolveSkill, SKILL_NAMES, vocabularyKey } from "./skill-identity.js";

const { ApplicationV2, DialogV2, HandlebarsApplicationMixin } = foundry.applications.api;

const PARTS_PATH = "systems/mgt2/templates/chargen";

/** The pool the table chose, world-scoped and not user-facing. */
export const PACKAGE_SETTING = "chargenPackage";

/** Stamped on every skill the package grants, so a sheet can tell one from a career table's. */
const PACKAGE_TABLE = "package";

/**
 * Folio 50's shared skills package: *"as a group, all Travellers select one of the following skill
 * packages … each Traveller takes it in turns to select an item from the package.
 */
export const Package = {

    /** @returns {{name: string, skills: string[]}} */
    read() {
        const stored = game.settings.get("mgt2", PACKAGE_SETTING) ?? {};
        return { name: stored.name ?? "", skills: [...(stored.skills ?? [])] };
    },

    async write({ name = "", skills = [] } = {}) {
        return game.settings.set("mgt2", PACKAGE_SETTING, { name, skills });
    },

    /** One typed entry read as a grant, level 1 when no number is typed. @returns {{label: string, name: string, level: number}} */
    entry(text) {
        return MGT2Helper.skillEntry(text, 1);
    },

    picks(actor) {
        return [...Chargen.read(actor).packagePicks];
    },

    /** The skill groups a table can pick from, once per name: the world's, then each Item compendium's index. */
    async groups() {
        const byName = (a, b) => a.name.localeCompare(b.name, game.i18n.lang);
        const world = game.items.filter(item => item.type === "skillset")
            .map(item => ({ name: item.name, rows: item.system.rows })).sort(byName);
        // Only the packs this user may open: a hidden one's index is refused on a player's client.
        const visible = game.packs.filter(pack => (pack.documentName === "Item") && pack.visible);
        const packed = (await CareerLibrary.entries(["system.rows"], visible)).filter(({ entry }) => entry.type === "skillset")
            .map(({ entry }) => ({ name: entry.name, rows: entry.system?.rows ?? [] })).sort(byName);
        const seen = new Set();
        return [...world, ...packed].filter(group => {
            const key = MGT2Helper.skillSlug(group.name);
            return !seen.has(key) && seen.add(key);
        });
    },

    /** A group's rows as the pool stores them, every level written: a bare name reads as 1. */
    fromRows(rows) {
        return rows.filter(row => row.name?.trim()).map(row => `${row.name.trim()} ${row.level ?? 0}`);
    },

    /**
     * What is left of the pool — a **multiset** difference and not a set one, because one printed
     * package lists the same skill twice and taking it once must leave the other.
     * @returns {string[]}
     */
    remaining(roster) {
        const declared = this.read();
        const taken = new Map();
        // By identity, so a pick typed `Pilote 1` drains a package that prints `Pilot 1`.
        const bump = name => {
            const key = MGT2Helper.skillKey(name);
            taken.set(key, (taken.get(key) ?? 0) + 1);
        };
        for ( const actor of roster ) for ( const pick of this.picks(actor) ) bump(this.entry(pick).name);
        for ( const actor of game.actors ) {
            if ( (actor.type !== "character") || Chargen.isInCreation(actor) ) continue;
            // The picks a Traveller left creation with, which a raise of a skill they held leaves no other trace of.
            const kept = actor.getFlag(CHARGEN_SCOPE, PACKAGE_TAKEN_KEY);
            if ( kept ) {
                if ( kept.name === declared.name ) for ( const pick of kept.picks ?? [] ) bump(this.entry(pick).name);
                continue;
            }
            // A Traveller who finished before the picks were kept: the skills the package wrote.
            for ( const skill of Grants.skills(actor) ) {
                const provenance = skill.system.provenance;
                if ( (provenance?.table === PACKAGE_TABLE) && (provenance.note === declared.name) ) bump(skill.name);
            }
        }
        return declared.skills.filter(text => {
            const key = MGT2Helper.skillKey(this.entry(text).name);
            const held = taken.get(key) ?? 0;
            if ( !held ) return true;
            taken.set(key, held - 1);
            return false;
        });
    },

    /**
     * Whose turn it is: fewest picks taken, the roster's own order breaking the tie.
     * @returns {Actor|null}
     */
    turn(roster) {
        if ( !roster.length ) return null;
        const fewest = Math.min(...roster.map(actor => this.picks(actor).length));
        return roster.find(actor => this.picks(actor).length === fewest) ?? null;
    },

    /** The solo option's one skill, taken once and recorded where the package's picks are. */
    async takeSolo(actor, name) {
        if ( !actor?.canUserModify(game.user, "update") || this.picks(actor).length ) return null;
        const speciality = await this.speciality(actor, name, 1);
        if ( speciality === null ) return null;
        await Chargen.update(actor, { packagePicks: [name] });
        return Grants.grantSkill(actor, { name, speciality, level: 1, mode: "atLeast",
            provenance: { term: Chargen.read(actor).term, table: PACKAGE_TABLE, note: name } });
    },

    /**
     * Core folio 58: a Traveller picks a speciality when they gain level 1 in a skill that has two or more.
     * A package prints the skill bare, so the pick is asked here, out of the skill vocabulary.
     * @returns {Promise<string|null>}   The speciality in the reader's language, "" when none is asked, null when cancelled
     */
    async speciality(actor, name, level) {
        if ( level < 1 ) return "";
        const id = resolveSkill(name);
        if ( !id || id.speciality || id.typed ) return "";
        const keys = Object.keys(SKILL_NAMES[id.skill] ?? {}).filter(key => key !== "name");
        if ( keys.length < 2 ) return "";
        // A Traveller who already holds one of its specialities keeps the grant on what they hold.
        const held = Grants.skills(actor).some(skill => MGT2Helper.matchesSkill(MGT2Helper.skillParent(skill.name) ?? skill.name, name)
            && MGT2Helper.skillSpeciality(skill));
        if ( held ) return "";
        // Shown in the reader's language, stored in the language the package names the skill in.
        const label = key => game.i18n.localize(`MGT2.Skills.${id.skill}.${key}`).split("|")[0].trim();
        const typed = vocabularyKey(name);
        const lang = Math.max(0, SKILL_NAMES[id.skill].name.findIndex(names => names.split("|")
            .some(one => vocabularyKey(one) === typed)));
        const stored = key => SKILL_NAMES[id.skill][key][lang].split("|")[0].trim();
        const options = keys.map(key => `<option value="${foundry.utils.escapeHTML(stored(key))}">${
            foundry.utils.escapeHTML(label(key))}</option>`).join("");
        const picked = await DialogV2.prompt({
            window: { title: "MGT2.Chargen.Term.PickSpeciality" },
            classes: ["mgt2"],
            content: `<div class="form-group"><label>${foundry.utils.escapeHTML(MGT2Helper.skillLabel(name))}</label>
                <select name="speciality">${options}</select></div>`,
            ok: { label: "MGT2.Chargen.Term.Apply", callback: (event, button) => button.form.elements.speciality.value },
            rejectClose: false
        });
        return picked || null;
    },

    /** Take one entry out of the pool. */
    async take(actor, text) {
        const entry = this.entry(text);
        if ( !actor || !entry.name ) return null;
        if ( !actor.canUserModify(game.user, "update") ) {
            ui.notifications.warn(game.i18n.format("MGT2.Chargen.Screen.NoPermission", { name: actor.name }));
            return null;
        }
        const speciality = await this.speciality(actor, entry.name, entry.level);
        if ( speciality === null ) return null;
        await Chargen.update(actor, { packagePicks: [...this.picks(actor), entry.label] });
        return Grants.grantSkill(actor, {
            name: entry.name, speciality, level: entry.level, mode: "atLeast",
            provenance: { term: Chargen.read(actor).term, table: PACKAGE_TABLE, note: this.read().name }
        });
    }
};

/**
 * Folio 48's ship debate: *"only one Traveller may start the campaign owning a ship … each of the
 * others gains Cr25000 per year, per ship rolled"*.
 */
const Ships = {

    /** @returns {object[]} Rows carrying their own index, which is what a write back addresses. */
    rows(actor) {
        return (actor?.system.entitlements ?? [])
            .map((row, index) => ({ ...row, index }))
            .filter(row => row.kind === "ship");
    },

    kept(actor) {
        return this.rows(actor).filter(row => !row.surrendered).length;
    },

    /** Folio 48 pays per ship ROLLED, and a mortgaged ship rolled again stacks on its row as a count. */
    givenUp(actor) {
        return this.rows(actor).filter(row => row.surrendered).reduce((sum, row) => sum + (row.count || 1), 0);
    },

    /**
     * Settle it for the whole table at once.
     * @param {string} keeper   The actor id that starts the campaign owning a ship
     */
    async elect(roster, keeper) {
        const holders = roster.filter(actor => this.rows(actor).length);
        for ( const actor of holders ) {
            if ( actor.canUserModify(game.user, "update") ) continue;
            ui.notifications.warn(game.i18n.format("MGT2.Chargen.Screen.NoPermission", { name: actor.name }));
            return null;
        }
        for ( const actor of holders ) {
            const surrendered = actor.id !== keeper;
            const rows = (actor.system.entitlements ?? []).map(row =>
                (row.kind === "ship") ? { ...row, surrendered } : { ...row });
            await actor.update({ "system.entitlements": rows });
        }
        return holders;
    }
};

/**
 * The closing screen — the two steps that are group-level by construction, and the transition out
 * of creation.
 * @extends {ApplicationV2}
 */
export class ChargenClose extends MGT2Screen(HandlebarsApplicationMixin(ApplicationV2)) {

    /** @inheritDoc */
    static DEFAULT_OPTIONS = {
        id: "mgt2-chargen-close",
        classes: ["mgt2", "chargen", "chargen-close", "nopad"],
        position: { width: 980, height: 660 },
        window: { resizable: true, icon: "fa-solid fa-flag-checkered", title: "MGT2.Chargen.Close.Title" },
        actions: {
            benefit: ChargenClose.#onBenefit,
            redeem: ChargenClose.#onRedeem,
            keepShip: ChargenClose.#onKeepShip,
            commitShares: ChargenClose.#onCommitShares,
            takeSkill: ChargenClose.#onTakeSkill,
            takeSoloSkill: ChargenClose.#onTakeSoloSkill,
            editPackage: ChargenClose.#onEditPackage,
            finish: ChargenClose.#onFinish,
            finishAll: ChargenClose.#onFinishAll,
            openActor: ChargenClose.#onOpenActor
        }
    };

    /** @inheritDoc */
    static PARTS = {
        masthead: { template: `${PARTS_PATH}/close-masthead.html` },
        roster: { template: `${PARTS_PATH}/close-roster.html`, scrollable: [""] },
        ship: { template: `${PARTS_PATH}/close-ship.html` },
        package: { template: `${PARTS_PATH}/close-package.html` }
    };

    static async open() {
        const screen = foundry.applications.instances.get("mgt2-chargen-close") ?? new ChargenClose();
        return screen.render({ force: true });
    }

    /** Every actor this screen has written into `apps`, which is not the same as the current roster. */
    #registered = new Set();

    /** The creation grid's two registrations: `game.actors.apps` is an ARRAY, and keeps an orphan otherwise. */
    #syncRegistrations(actors) {
        const wanted = new Set(actors.filter(actor => actor));
        for ( const actor of this.#registered ) {
            if ( !wanted.has(actor) ) delete actor.apps[this.id];
        }
        for ( const actor of wanted ) actor.apps[this.id] = this;
        this.#registered = wanted;
        const apps = game.actors.apps;
        for ( let i = apps.length - 1; i >= 0; i-- ) {
            if ( (apps[i] !== this) && (apps[i] instanceof ChargenClose) ) apps.splice(i, 1);
        }
        if ( !apps.includes(this) ) apps.push(this);
    }

    /** @inheritDoc */
    _tearDown(options) {
        super._tearDown(options);
        for ( const actor of this.#registered ) delete actor.apps[this.id];
        this.#registered = new Set();
        const index = game.actors.apps.indexOf(this);
        if ( index >= 0 ) game.actors.apps.splice(index, 1);
    }

    /** @inheritDoc */
    async _prepareContext(options) {
        const context = await super._prepareContext(options);
        const roster = Chargen.roster().sort((a, b) => a.name.localeCompare(b.name));
        this.#syncRegistrations(roster);

        // Solo generation removes the Connections Rule and **both** of these steps, degenerating
        // the grid to one column.
        const solo = CreationOptions.solo();
        context.solo = solo;
        context.empty = !roster.length;
        context.columns = roster.map(actor => ChargenClose.#row(actor));
        // Tearing the table down is a GROUP action, offered only to a user who may write every column:
        // anyone else would half-apply it, the state `Ships.elect` already refuses whole.
        context.canFinishAll = !context.empty && context.columns.every(column => column.canEdit);
        context.serving = context.columns.filter(column => column.serving).length;
        context.owed = context.columns.reduce((sum, column) => sum + column.rolls, 0);
        context.ship = solo ? null : ChargenClose.#ship(context.columns);
        context.package = solo ? null : ChargenClose.#package(roster);
        context.soloPicks = solo ? roster.map(actor => ({ id: actor.id, name: actor.name,
            canEdit: actor.canUserModify(game.user, "update"), taken: Package.picks(actor)[0] ?? "" })) : [];
        return context;
    }

    /** One Traveller's whole account, read off the actor and the ledger. Nothing here is stored. */
    static #row(actor) {
        const summary = Muster.summary(actor);
        const ships = Ships.rows(actor);
        const pension = summary.pension + Muster.pensionInLieuOfShip(actor, Ships.givenUp(actor));
        return {
            id: actor.id, name: actor.name, actor,
            canEdit: actor.canUserModify(game.user, "update"),
            // Mustering out reads CLOSED careers still owed a roll: a Traveller still in their first has none.
            canBenefit: Chargen.careers(actor).some(record => (record.system.exitMode !== "stillServing")
                && (Muster.rollsLeft(actor, record.id) > 0)),
            age: summary.age,
            serving: Chargen.isServing(actor),
            terms: Chargen.termsServed(actor),
            // What the ledger still owes, plus the rank bonus that is DERIVED and never written into it:
            // written, it would count twice on the next recompute.
            rolls: summary.rolls,
            careers: summary.careers.map(career => ({
                id: career.id, name: career.name, terms: career.terms, rank: career.rank,
                rolls: career.ledger + career.bonusRolls,
                pension: career.pension ? MGT2Helper.credits(career.pension) : ""
            })),
            cash: summary.cash,
            cashSlots: Array.fromRange(summary.cash.limit).map(index => index < summary.cash.taken),
            cashFull: summary.cash.taken >= summary.cash.limit,
            preplay: MGT2Helper.credits(summary.preplayLimit),
            pension: summary.pension,
            pensionPaid: pension > 0,
            pensionText: MGT2Helper.credits(pension),
            shipShares: summary.shipShares,
            ships: { held: ships.reduce((sum, row) => sum + (row.count || 1), 0), kept: Ships.kept(actor),
                givenUp: Ships.givenUp(actor) },
            benefits: (actor.system.entitlements ?? []).map((row, index) => ({
                index,
                kind: game.i18n.localize(MGT2.BenefitKinds[row.kind] ?? row.kind),
                label: Muster.label(row),
                redeemed: row.redeemed, surrendered: row.surrendered,
                open: !row.redeemed && !row.surrendered
            }))
        };
    }

    /** The ship election. */
    static #ship(columns) {
        const holders = columns.filter(column => column.ships.held);
        const kept = holders.filter(column => column.ships.kept);
        // **Settled is not "somebody still holds one"** — before the debate every holder does.
        const settled = (kept.length === 1)
            && holders.every(column => column.ships.kept || column.ships.givenUp);
        return {
            holders: holders.map(column => ({ ...column, keeps: settled && !!column.ships.kept })),
            keeperName: settled ? kept[0].name : "",
            // Core p.48: shares put towards the kept ship pay no Cr1000 a year, so each Traveller says how many.
            sharers: settled ? columns.filter(column => column.shipShares).map(column => ({ id: column.id,
                name: column.name, canEdit: column.canEdit, shares: column.shipShares,
                committed: column.actor.system.finance.shipSharesCommitted ?? 0 })) : [],
            perYear: MGT2Helper.credits(MGT2.MusterOut.shipForgone),
            shareYear: MGT2Helper.credits(MGT2.MusterOut.shipShareUnspent)
        };
    }

    /** The pool, what is left of it, and whose turn it is — all three derived from the roster. */
    static #package(roster) {
        const declared = Package.read();
        const remaining = Package.remaining(roster);
        const turn = Package.turn(roster);
        return {
            name: declared.name,
            declared: declared.skills.length,
            remaining,
            drained: (declared.skills.length > 0) && !remaining.length,
            turnId: turn?.id ?? "",
            turnName: turn?.name ?? "",
            // The tally is what makes the rotation legible — and it is also what the rotation is
            // computed from, so a table can see why it is whose turn it is.
            takenBy: roster.map(actor => ({ name: actor.name, n: Package.picks(actor).length })),
            canEdit: game.user.isGM
        };
    }

    static #actorOf(target) {
        return game.actors.get(target.closest("[data-actor-id]")?.dataset.actorId);
    }

    /** One Benefit roll, end to end in one action. */
    static async #onBenefit(event, target) {
        const actor = ChargenClose.#actorOf(target);
        if ( !actor ) return;
        const asked = await ChargenClose.#askBenefit(actor);
        if ( !asked ) return;
        const rolled = await Muster.roll(actor, asked);
        if ( !rolled ) return;
        const provenance = { career: asked.career, table: MUSTER_TABLE,
            term: actor.items.get(asked.career).system.termLog.at(-1)?.term ?? Chargen.read(actor).term,
            note: game.i18n.localize(`MGT2.Chargen.Muster.Column.${asked.column}`) };
        const printed = Muster.rowFor(actor.items.get(asked.career), asked.column, rolled.roll.total);

        if ( asked.column === "cash" ) {
            // A template with no Cash column spends nothing until the referee reads the amount off the book.
            const credits = printed.cash ?? await Muster.promptCash(rolled.roll.total);
            if ( credits === null ) {
                Muster.forget(actor);
                return ui.notifications.warn(game.i18n.localize("MGT2.Chargen.Close.RollDiscarded"));
            }
            await Muster.take(actor, { kind: "cash", credits, provenance,
                category: game.i18n.localize("MGT2.Chargen.Muster.Column.cash") });
            return this.render();
        }
        // The career template carries its own printed column, so the row the dice landed on IS the
        // outcome; asking is what a career whose template holds no table falls back to.
        if ( printed.cell && Muster.rerolls(actor, printed.cell) ) {
            Muster.forget(actor);
            return ui.notifications.warn(game.i18n.format("MGT2.Chargen.Muster.Reroll", { what: printed.cell.text }));
        }
        if ( printed.cell ) {
            await applyCell(actor, printed.cell, { provenance });
            await Muster.spendRoll(actor, provenance, printed.cell.text);
            return this.render();
        }
        const benefit = await Muster.promptRow(actor, { total: rolled.roll.total, provenance });
        if ( !benefit ) {
            Muster.forget(actor);
            return ui.notifications.warn(game.i18n.localize("MGT2.Chargen.Close.RollDiscarded"));
        }
        await Muster.take(actor, benefit);
        return this.render();
    }

    /** Which career the roll belongs to and which column it is made on. */
    static async #askBenefit(actor) {
        const entitlement = Muster.entitlement(actor);
        const careers = entitlement.careers.filter(career => (career.record.system.exitMode !== "stillServing")
            && (Muster.rollsLeft(actor, career.id) > 0));
        if ( !careers.length ) {
            ui.notifications.warn(game.i18n.format("MGT2.Chargen.Close.NoCareers", { name: actor.name }));
            return null;
        }
        const cash = Muster.cash(actor);
        const options = careers.map(career =>
            `<option value="${career.id}">${foundry.utils.escapeHTML(career.name)} — `
            + `${game.i18n.format("MGT2.Chargen.Close.RollsLeft", { n: career.ledger + career.bonusRolls })}`
            + `</option>`).join("");
        const columns = [["other", "MGT2.Chargen.Muster.Column.other"], ["cash", "MGT2.Chargen.Muster.Column.cash"]]
            .map(([value, key]) => `<option value="${value}"${(value === "cash") && !cash.left ? " disabled" : ""}>`
                + `${game.i18n.localize(key)}</option>`).join("");
        return DialogV2.prompt({
            window: { title: "MGT2.Chargen.Close.RollBenefit" },
            classes: ["mgt2"],
            content: `<p>${game.i18n.format("MGT2.Chargen.Close.CashLeft",
                { taken: cash.taken, limit: cash.limit })}</p>
                <div class="form-group"><label>${game.i18n.localize("MGT2.Chargen.Close.Career")}</label>
                <select name="career">${options}</select></div>
                <div class="form-group"><label>${game.i18n.localize("MGT2.Chargen.Close.Column")}</label>
                <select name="column">${columns}</select></div>`,
            ok: { label: "MGT2.Chargen.Close.Roll",
                callback: (event, button) => ({ career: button.form.elements.career.value,
                    column: button.form.elements.column.value }) },
            rejectClose: false
        });
    }

    /** @this {ChargenClose} */
    static async #onRedeem(event, target) {
        const actor = ChargenClose.#actorOf(target);
        if ( !actor ) return;
        return BenefitPicker.open(actor, Number(target.dataset.index));
    }

    /**
     * The election, and it writes every holder rather than one: electing an owner is also declaring
     * the rest paid off, so the two halves cannot be separate gestures.
     */
    static async #onKeepShip(event, target) {
        const actor = ChargenClose.#actorOf(target);
        if ( !actor ) return;
        await Ships.elect(Chargen.roster(), actor.id);
        return this.render();
    }

    /** How many of a Traveller's Ship Shares go towards the ship the table kept. */
    static async #onCommitShares(event, target) {
        const actor = ChargenClose.#actorOf(target);
        if ( !actor?.canUserModify(game.user, "update") ) return;
        const field = target.closest("[data-actor-id]").querySelector("input[name=committed]");
        const committed = Math.clamp(Math.round(Number(field?.value) || 0), 0, actor.system.finance.shipShares ?? 0);
        await actor.update({ "system.finance.shipSharesCommitted": committed });
        return this.render();
    }

    /** @this {ChargenClose} */
    static async #onTakeSkill(event, target) {
        const actor = ChargenClose.#actorOf(target);
        if ( !actor ) return;
        await Package.take(actor, target.dataset.entry);
        return this.render();
    }

    /** Companion p.13's solo generation: one skill at level 1, typed by the player, in place of the package. */
    static async #onTakeSoloSkill(event, target) {
        const actor = ChargenClose.#actorOf(target);
        if ( !actor ) return;
        const typed = await DialogV2.prompt({
            window: { title: "MGT2.Chargen.Close.SoloTake" },
            classes: ["mgt2"],
            content: `<p>${game.i18n.localize("MGT2.Chargen.Close.SoloHint")}</p>
                <div class="form-group"><input type="text" name="skill" value=""></div>`,
            ok: { label: "MGT2.Chargen.Close.Take", callback: (event, button) => button.form.elements.skill.value.trim() },
            rejectClose: false
        });
        if ( !typed ) return;
        await Package.takeSolo(actor, typed);
        return this.render();
    }

    /** The table declares the package, once: typed, or copied from a skill group. */
    static async #onEditPackage() {
        const current = Package.read();
        const groups = await Package.groups();
        const picker = groups.length ? `<div class="form-group"><label>${game.i18n.localize("MGT2.Chargen.Close.PackageGroup")}</label>
                <select name="group"><option value=""></option>${groups.map((group, index) =>
                    `<option value="${index}">${foundry.utils.escapeHTML(group.name)}</option>`).join("")}</select></div>` : "";
        const typed = await DialogV2.prompt({
            window: { title: "MGT2.Chargen.Close.PackageEdit" },
            classes: ["mgt2"],
            content: `<p>${game.i18n.localize("MGT2.Chargen.Close.PackageHint")}</p>${picker}
                <div class="form-group"><label>${game.i18n.localize("MGT2.Chargen.Close.PackageName")}</label>
                <input type="text" name="name" value="${foundry.utils.escapeHTML(current.name)}"></div>
                <div class="form-group"><label>${game.i18n.localize("MGT2.Chargen.Close.PackageSkills")}</label>
                <textarea name="skills" rows="4">${foundry.utils.escapeHTML(current.skills.join(", "))}</textarea></div>`,
            ok: { label: "MGT2.Chargen.Close.PackageSave",
                callback: (event, button) => ({
                    name: button.form.elements.name.value.trim(),
                    skills: MGT2Helper.skillEntries(button.form.elements.skills.value).map(entry => entry.label)
                }) },
            render: (event, dialog) => {
                const form = dialog.element.querySelector("form");
                form?.elements.group?.addEventListener("change", ({ target }) => {
                    const group = groups[target.value];
                    if ( !group ) return;
                    form.elements.name.value = group.name;
                    form.elements.skills.value = Package.fromRows(group.rows).join(", ");
                });
            },
            rejectClose: false
        });
        if ( !typed ) return;
        await Package.write(typed);
        return this.render();
    }

    /** The transition out, one Traveller at a time. */
    static async #onFinish(event, target) {
        const actor = ChargenClose.#actorOf(target);
        if ( !actor ) return;
        const confirmed = await ChargenClose.#confirmFinish([actor]);
        if ( !confirmed ) return;
        await ChargenClose.finish(actor);
        return this.render();
    }

    /** @this {ChargenClose} */
    static async #onFinishAll() {
        const roster = Chargen.roster();
        if ( !roster.length ) return;
        // Whole or not at all, as the ship election is: a roster half torn down is worse than one
        // not torn down, and the confirmation must never name a Traveller this user cannot write.
        for ( const actor of roster ) {
            if ( actor.canUserModify(game.user, "update") ) continue;
            ui.notifications.warn(game.i18n.format("MGT2.Chargen.Screen.NoPermission", { name: actor.name }));
            return;
        }
        const confirmed = await ChargenClose.#confirmFinish(roster);
        if ( !confirmed ) return;
        for ( const actor of roster ) await ChargenClose.finish(actor);
        return this.render();
    }

    /** Finishing drops the flag and keeps the history, so it confirms what is thrown away: rolls, a career, the pool. */
    static async #confirmFinish(actors) {
        const warnings = [];
        const serving = actors.filter(actor => Chargen.isServing(actor));
        const owed = actors.reduce((sum, actor) => sum + Muster.entitlement(actor).rolls, 0);
        if ( serving.length ) {
            warnings.push(game.i18n.format("MGT2.Chargen.Close.WarnServing",
                { names: serving.map(actor => actor.name).join(", ") }));
        }
        if ( owed > 0 ) warnings.push(MGT2Helper.plural("MGT2.Chargen.Close.WarnRolls", owed));
        // Core p.48: one Traveller keeps a ship, so a holder who leaves before the others give theirs up banks nothing.
        const keepers = Chargen.roster().filter(actor => Ships.kept(actor));
        const unsettled = (keepers.length > 1) ? actors.filter(actor => keepers.includes(actor)) : [];
        if ( unsettled.length ) {
            warnings.push(game.i18n.format("MGT2.Chargen.Close.WarnShip",
                { names: unsettled.map(actor => actor.name).join(", ") }));
        }
        const left = CreationOptions.solo() ? 0 : Package.remaining(Chargen.roster()).length;
        if ( left ) warnings.push(MGT2Helper.plural("MGT2.Chargen.Close.WarnPackage", left));
        const list = warnings.map(text => `<li>${foundry.utils.escapeHTML(text)}</li>`).join("");
        return DialogV2.confirm({
            window: { title: "MGT2.Chargen.Close.Finish" },
            classes: ["mgt2"],
            content: `<p>${game.i18n.format("MGT2.Chargen.Close.FinishHint",
                { names: actors.map(actor => actor.name).join(", ") })}</p>`
                + (list ? `<ul>${list}</ul>` : ""),
            rejectClose: false
        });
    }

    /** Bank the pension, stamp an empty Hits pool under the world's rule, and take the flag off, in that order. */
    static async finish(actor) {
        if ( !actor.canUserModify(game.user, "update") ) {
            ui.notifications.warn(game.i18n.format("MGT2.Chargen.Screen.NoPermission", { name: actor.name }));
            return null;
        }
        await Muster.applyPension(actor, { shipsGivenUp: Ships.givenUp(actor) });
        if ( actor.system.hitsRuleApplies && !actor.system.characteristics.hits.base ) {
            await actor.system.setHitsFromCharacteristics();
        }
        // Core p.52: medical care and anagathics are paid out of the Benefits first; the rest stays debt.
        const { credits, debt } = actor.system.finance;
        if ( Math.min(credits, debt) > 0 ) {
            const paid = Math.min(credits, debt);
            await actor.update({ "system.finance.credits": credits - paid, "system.finance.debt": debt - paid });
        }
        const age = actor.system.personal.age;
        if ( !age || (age === actor.getFlag("mgt2", "writtenAge")) ) {
            const written = String(Chargen.age(actor));
            await actor.update({ "system.personal.age": written, "flags.mgt2.writtenAge": written });
        }
        return Chargen.finish(actor);
    }

    /** @this {ChargenClose} */
    static #onOpenActor(event, target) {
        ChargenClose.#actorOf(target)?.sheet?.render({ force: true });
    }
}
