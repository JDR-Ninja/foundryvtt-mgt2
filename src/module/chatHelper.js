import { CharacterPrompts } from "./actors/character-prompts.js";
import { checkOf, jumpToMessage } from "./chat-message.js";
import { renderRollCard } from "./checks.js";
import { Rules } from "./rules.js";
import { MGT2 } from "./config.js";
import { MGT2Helper } from "./helper.js";
import { LootScreen } from "./loot.js";
import { LOOT } from "./loot-share.js";
import { injectAskTheSame, REQUEST, setupRequestCard } from "./request.js";
import { injectAskedStrip } from "./request-answer.js";
import { armChain } from "./roll-prompt.js";
import { damageOptions, wireDamageTray } from "./damage-tray.js";
import { traitGloss, traitLabel } from "./traits.js";

/** The check card's own chain control, offered only where the referee turns it on. */
export const CHAIN_INTO_SETTING = "check.chainInto";

/** Take a card's button out, and the row with it when that button was all the row held. */
export function stripCardButton(button) {
    const buttons = button?.closest(".cbtns");
    button?.remove();
    if (buttons && !buttons.childElementCount) buttons.remove();
}

/** The switch reaches the cards already in the log: the button is in the stored content, so this re-renders. */
export function refreshChainInto() {
    for (const li of ui.chat?.element?.querySelectorAll(".chat-message[data-message-id]") ?? []) {
        const message = game.messages.get(li.dataset.messageId);
        if (checkOf(message)) ui.chat.updateMessage(message);
    }
}

/** The lineage links: a chain strip's sources, an opposed line's one source, an answered request line. */
export function wireChainSources(html) {
    for (const link of html.querySelectorAll('[data-action="chainSource"]')) {
        link.addEventListener("click", event => {
            event.preventDefault();
            jumpToMessage(link.dataset.messageId);
        });
    }
}

export class ChatHelper {

    /**
     * Wire up the interactive buttons of a rendered chat card.
     * @param {ChatMessage} message   The message being rendered
     * @param {HTMLElement} html      The rendered message element
     */
    static setupCardListeners(message, html) {
        if (!message || !html) {
            return;
        }

        // The request card owns its own controls, and it is the only sub-type that renders its
        // whole `li` — so it takes the branch before anything reaches for a `.card` inside it.
        if (message.type === REQUEST) {
            return setupRequestCard(message, html);
        }
        if (message.type === LOOT) {
            html.querySelector('[data-action="openLoot"]')?.addEventListener("click", () => LootScreen.follow(message));
            return;
        }
        // The third door onto the Docket, and — on a check that answered one — the strip naming the
        // request it came from.
        injectAskTheSame(message, html);
        injectAskedStrip(message, html);

        const rollDamage = html.querySelector('button[data-action="rollDamage"]');
        if (rollDamage) {
            // The attacker rolls the damage, or the referee: another player's click posted a second card.
            if (!message.isAuthor && !game.user.isGM) rollDamage.hidden = true;
            rollDamage.addEventListener("click", async event => {
                if (rollDamage.disabled) return;
                rollDamage.disabled = true;
                try { await this._processRollDamageButtonEvent(message, event); }
                finally { rollDamage.disabled = false; }
            });
        }

        const applyDamage = html.querySelector('button[data-action="damage"]');
        if (applyDamage) {
            applyDamage.addEventListener("click", async event => {
                await this._applyChatCardDamage(message, event);
            });
        }

        const firstAid = html.querySelector('button[data-action="firstAid"]');
        if (firstAid) {
            firstAid.addEventListener("click", async event => {
                await this._applyChatCardFirstAid(message, event);
            });
        }
        ChatHelper.#wireRepair(message, html);

        // A card with the application tray reads each target itself; one without it predates the tray.
        const tray = wireDamageTray(message, html);

        // Which reading applies is the defender's call, and each viewer makes it for themselves —
        // so the pick lives in the DOM and never touches the message.
        for (const option of tray ? [] : html.querySelectorAll(".dmgpick > [data-transform]")) {
            option.addEventListener("click", () => this._pickTransform(message, option, true));
        }
        for (const option of html.querySelectorAll(".dmgface > [data-facing]")) {
            option.addEventListener("click", () => this.#pickFacing(option));
        }

        // The defender's traits answer which reading is right, and the defender is whichever token
        // the referee has selected — a question asked here and never at attack time, so the mark is
        // recomputed as the card is approached rather than baked into the message.
        if (!tray && html.querySelector(".dmgpick")) {
            const mark = () => {
                this.#markTransform(message, html);
                this.#markFacing(html);
            };
            html.addEventListener("pointerenter", mark);
            mark();
        }

        // Core folio 78: the winner of the opposed check picks what the grapple did, so the menu
        // hangs off the card that holds the comparison rather than off either sheet.
        const grapple = html.querySelector('button[data-action="grapple"]');
        if (grapple) {
            grapple.addEventListener("click", async event => {
                await this._resolveGrapple(message, event);
            });
        }

        // The offering side of the chain: this check is held for whatever is rolled next.
        const chainInto = html.querySelector('button[data-action="chainInto"]');
        if (!game.settings.get("mgt2", CHAIN_INTO_SETTING)) {
            stripCardButton(chainInto);
        }
        else if (chainInto) {
            chainInto.addEventListener("click", event => {
                event.preventDefault();
                const check = checkOf(message);
                const count = armChain(message.id);
                ui.notifications.info(game.i18n.format("MGT2.Chat.Roll.ChainArmed", {
                    source: check?.label || message.speaker?.alias || "",
                    dm: MGT2Helper.signed(MGT2Helper.taskChainDM(check?.effect ?? 0), "+0"),
                    count
                }));
            });
        }

        wireChainSources(html);

        // Indexed buttons are meaningless without the flag that describes them, and a third-party
        // module may well render its own button[data-index].
        if (message.flags?.mgt2?.buttons?.length) {
            for (const button of html.querySelectorAll("button[data-index]")) {
                button.addEventListener("click", async event => {
                    await this._processRollButtonEvent(message, event);
                });
            }
        }
    }

    static async _processRollButtonEvent(message, event) {
        event.preventDefault();
        event.stopPropagation();
        const button = message.flags?.mgt2?.buttons?.[event.currentTarget.dataset.index];
        if (!button) return;

        const roll = await new Roll(button.formula, {}).roll();
        const total = Math.round(roll.total * 100) / 100;

        return roll.toMessage({
            author: game.user.id,
            speaker: message.speaker,
            content: await renderRollCard({
                roll,
                rollObjectName: button.message.objectName,
                lines: [MGT2Helper.format(button.message.flavor, total)]
            })
        });
    }

    /** Roll the attack's three readings into one message. */
    static async _processRollDamageButtonEvent(message, event) {
        event.preventDefault();
        event.stopPropagation();
        const damage = message.flags?.mgt2?.damage;
        if (!damage?.formula) return;

        // Core p.77: the attack's Effect and a melee attack's STR DM; CSC folio 137 a psi weapon's PSI; folio 79 a burst.
        const terms = MGT2Helper.damageBonuses(damage);
        const bonus = terms.map(term => MGT2Helper.getFormulaDM(term)).join("");
        const flat = terms.reduce((sum, term) => sum + term, 0);

        // The books print `3D`, `3DD` and `3D3` and Foundry parses none of the three, so the stored
        // score is normalised here; an unresolved term throws out of the click handler rather than
        // reporting anything.
        const formula = MGT2Helper.damageFormula(damage.formula);
        if (!Roll.validate(formula + bonus)) {
            return ui.notifications.error(
                game.i18n.format("MGT2.Errors.InvalidDamageFormula", { formula: damage.formula }));
        }

        // Core p.78: a Destructive weapon multiplies the total rolled by 10 — written either as the
        // doubled D of `3DD` or as the trait.
        const boost = (MGT2Helper.isDestructive(damage.formula) || damage.destructive) ? 10 : 1;

        const full = await new Roll(MGT2Helper.yieldFormula(formula, damage.yieldFloor) + bonus, {}).roll();
        const reduced = await new Roll(MGT2Helper.reduceDamageFormula(formula) + bonus, {}).roll();
        const minimum = MGT2Helper.minimumDamage(formula) + flat;

        const payload = {
            // Read back on the apply path by Core folio 140's anti-light-weapon rule, which counts
            // the attack's dice — the same count either way round, since the bonus adds no die.
            formula: full.formula, total: full.total * boost,
            reduced: { formula: reduced.formula, total: reduced.total * boost },
            minimum: minimum * boost,
            destructive: boost > 1,
            blast: damage.blast === true,
            effect: damage.effect ?? 0,
            // A salvo's Effect multiplies instead of adding, yet still decides a critical (Core folio 168).
            critEffect: damage.critEffect ?? damage.effect ?? 0,
            scale: damage.scale ?? "ground",
            ap: damage.ap ?? 0,
            loPen: damage.loPen ?? 0,
            // HG p.29: what the MOUNT multiplies the wound by, applied after armour rather than
            // rolled into the dice — which is why it travels as a number instead of a formula.
            multiple: damage.multiple ?? 1,
            damageType: damage.damageType ?? [],
            stun: damage.stun === true,
            // Core folio 79: a Radiation weapon also delivers a dose, which needs the target and so
            // rides to the apply path with the rest of the pipeline's inputs.
            radiation: damage.radiation === true,
            // RH folio 106: an ion hit meets no armour and shuts a robot's brain down.
            ion: damage.ion === true,
            // The Poison or Diseased trait stays on the attacker; what the defender gets is a
            // `disease` Item built from its parameters, named after whatever carried it.
            hazards: damage.hazards ?? [],
            sourceName: damage.rollObjectName ?? ""
        };

        const context = {
            source: damage.rollObjectName ?? "",
            formula: [MGT2Helper.showFormula(formula), flat ? MGT2Helper.signed(flat) : ""].join(" ").trim(),
            chips: ChatHelper.#payloadChips(payload, damage),
            notes: ChatHelper.#reminders(damage),
            options: ChatHelper.#transformOptions(formula,
                { full: full.total, reduced: reduced.total, minimum }, boost, flat)
        };

        const targets = message.flags?.mgt2?.targets ?? [];

        return getDocumentClass("ChatMessage").create({
            author: game.user.id,
            speaker: message.speaker,
            // A private, blind or self attack keeps its damage as private as itself.
            whisper: message.whisper, blind: message.blind,
            rolls: [full, reduced],
            sound: CONFIG.sounds.dice,
            flags: { mgt2: { apply: payload, targets, attack: message.id } },
            content: await foundry.applications.handlebars.renderTemplate(
                "systems/mgt2/templates/chat/damage.html", context)
        });
    }

    /** The rest of the payload as chips; `hot` is what meets the target and is not resolved here. */
    static #payloadChips(payload, damage) {
        const chip = (label, hot = false) => ({ label, hot });
        const chips = [
            // MGT2.Scales is the damage-ratio table and carries only the two scales that have a
            // ratio, so a vehicle weapon has to name itself out of the weapon vocabulary instead.
            chip(game.i18n.localize((MGT2.Scales[payload.scale] ?? MGT2.WeaponScales[payload.scale])?.label
                ?? payload.scale)),
            ...payload.damageType.map(type => chip(game.i18n.localize(MGT2.DamageTypes[type] ?? type)))
        ];
        if (damage.effect) {
            chips.push(chip(`${game.i18n.localize("MGT2.Chat.Roll.Effect")} ${MGT2Helper.signed(damage.effect)}`));
        }
        if (damage.strengthDM) {
            chips.push(chip(`${game.i18n.localize("MGT2.Characteristics.strength.name")} ${
                MGT2Helper.signed(damage.strengthDM)}`));
        }
        if (damage.psiDM) {
            chips.push(chip(`${game.i18n.localize("MGT2.Characteristics.psionic.name")} ${MGT2Helper.signed(damage.psiDM)}`));
        }
        if (damage.psiPoints) {
            chips.push(chip(`${MGT2Helper.plural("MGT2.RollPrompt.ReachCost", damage.psiPoints,
                { points: damage.psiPoints })} ${MGT2Helper.signed(damage.psiPoints)}`));
        }
        if (damage.burst) {
            chips.push(chip(`${game.i18n.localize("MGT2.FireModes.burst")} ${MGT2Helper.signed(damage.burst)}`));
        }
        if (damage.yieldFloor) chips.push(chip(traitLabel({ family: "shipWeapon", key: MGT2Helper.yieldTrait(damage.yieldFloor) })));
        // Both meet the target's Protection when the card is applied: AP subtracts from it (Core p.79)
        // and Lo-Pen multiplies it (FC p.7).
        if (payload.ap) chips.push(chip(game.i18n.format("MGT2.Chat.Damage.AP", { score: payload.ap }), true));
        if (payload.loPen) chips.push(chip(game.i18n.format("MGT2.Chat.Damage.LoPen", { score: payload.loPen }), true));
        if (payload.destructive) chips.push(chip(game.i18n.localize("MGT2.Chat.Damage.Destructive"), true));
        if (payload.stun) chips.push(chip(game.i18n.localize("MGT2.Chat.Damage.Stun"), true));
        if (payload.effect >= 6) chips.push(chip(game.i18n.localize("MGT2.Chat.Damage.Floor"), true));
        return chips;
    }

    /** Aliens 3 folio 180: a Sonic hit's END check, stated for the table and rolled by nobody. */
    static #reminders(damage) {
        if ( !Number.isFinite(damage.sonic) ) return [];
        const sonic = { family: "weapon", key: "sonic", params: [{ slot: "score", value: String(damage.sonic), num: damage.sonic }] };
        return [`${traitLabel(sonic)} — ${traitGloss(sonic)}`];
    }

    /** The three readings, in the order the card offers them; the first is the one preselected. */
    static #transformOptions(formula, raw, boost, flat) {
        const detail = (expression, dice) => `${MGT2Helper.showFormula(expression)} = ${dice}`;
        const total = value => Math.max(0, value * boost);
        return [
            { key: "full", label: MGT2.DamageTransforms.full, total: total(raw.full),
                detail: detail(formula, raw.full - flat) },
            { key: "reduced", label: MGT2.DamageTransforms.reduced, total: total(raw.reduced),
                detail: detail(MGT2Helper.reduceDamageFormula(formula), raw.reduced - flat) },
            { key: "minimum", label: MGT2.DamageTransforms.minimum, total: total(raw.minimum),
                detail: detail(game.i18n.localize("MGT2.Chat.Damage.PerDie"), raw.minimum - flat) }
        ];
    }

    static #applyLabel(option) {
        return game.i18n.format("MGT2.Chat.Damage.Apply",
            { amount: option.total, transform: game.i18n.localize(option.label) });
    }

    /**
     * Mark the reading the selected target's traits select, and move the pick onto it while the
     * viewer has not made one of their own.
     */
    static #markTransform(message, html) {
        const pick = html.querySelector(".dmgpick");
        if (!message.flags?.mgt2?.apply) return;

        const types = message.flags.mgt2.apply.damageType ?? [];
        // The canvas may answer "who am I applying this to"; it may never answer "what is the
        // answer".
        const found = new Set((canvas.tokens?.controlled ?? [])
            .filter(token => token.actor?.isOwner)
            .map(token => token.actor.system.damageTransform?.(types))
            .filter(transform => transform));
        // Two targets that disagree have no one answer, so the card offers all three again.
        const transform = (found.size === 1) ? [...found][0] : null;

        html.querySelector(".card")?.classList.toggle("immune", transform === "immune");
        let chosen = null;
        for (const option of pick.children) {
            const marked = option.dataset.transform === transform;
            option.classList.toggle("bytraits", marked);
            if (marked) chosen = option;
        }
        if (chosen && (pick.dataset.picked !== "true")) ChatHelper._pickTransform(message, chosen);
    }

    /** Only a vehicle has more than one facing, so the strip appears only while one is selected. */
    static #markFacing(html) {
        const strip = html.querySelector(".dmgface");
        if (!strip) return;
        strip.hidden = !(canvas.tokens?.controlled ?? [])
            .some(token => token.actor?.isOwner && (token.actor.type === "vehicle"));
    }

    static #pickFacing(option) {
        for (const other of option.parentElement.querySelectorAll("[data-facing]")) {
            other.classList.toggle("on", other === option);
        }
    }

    static _pickTransform(message, option, byHand = false) {
        const pick = option.parentElement;
        if (byHand) pick.dataset.picked = "true";
        for (const other of pick.children) other.classList.toggle("on", other === option);

        const button = pick.parentElement.querySelector('button[data-action="damage"]');
        if (!button) return;
        const label = button.querySelector("span");
        const text = ChatHelper.#applyLabel({
            total: Number(option.dataset.total),
            label: MGT2.DamageTransforms[option.dataset.transform]
        });
        if (label) label.textContent = text;
        else button.textContent = text;
    }

    /** Only ever write to actors the user is allowed to modify. */
    static #targets() {
        const targets = canvas.tokens.controlled.filter(t => t.actor?.isOwner);
        if (targets.length === 0) ui.notifications.warn(game.i18n.localize("MGT2.Errors.NoOwnedTokenSelected"));
        return targets;
    }

    static async _applyChatCardDamage(message, event) {
        const targets = ChatHelper.#targets();
        if (targets.length === 0) return;

        const payload = message.flags?.mgt2?.apply;
        if (!payload) {
            // A card from before the pipeline carries only its roll, and applied it untouched.
            const total = message.rolls?.[0]?.total;
            if (total === undefined) return;
            return Promise.all(targets.map(t => t.actor.applyDamage(total, { raw: true })));
        }

        // A card that offers no reading — the grapple's own damage — is applied at face value, so
        // the two it does not carry must not be dereferenced.
        const card = event.currentTarget.closest(".card");
        const picked = card?.querySelector(".dmgpick > [data-transform].on")?.dataset.transform ?? "full";
        const amount = { full: payload.total, reduced: payload.reduced?.total, minimum: payload.minimum }[picked];
        const facing = card?.querySelector(".dmgface > [data-facing].on")?.dataset.facing ?? "front";
        for (const token of targets) await ChatHelper.applyToActor(token.actor, payload, amount, facing);
    }

    /** One attack on one actor: the wound, then whatever the attack carried beyond it. */
    static async applyToActor(actor, payload, amount, facing) {
        const result = await actor.applyDamage(amount, damageOptions(payload, facing));
        // Core p.79: what a Stun weapon deals past END is rounds of incapacitation, not injury.
        if (result?.rounds > 0) {
            ui.notifications.info(MGT2Helper.plural("MGT2.Actor.StunIncapacitated", result.rounds,
                { name: actor.name, rounds: result.rounds }));
        }
        // RH folio 106: an ion hit shuts a robot's brain down for as many rounds as it inflicted
        // and a hardened one shrugs it off — no wound anything on the sheet can hold.
        if (result?.shutdown > 0) {
            ui.notifications.info(MGT2Helper.plural("MGT2.Actor.robot.IonShutdown", result.shutdown,
                { name: actor.name, rounds: result.shutdown }));
        } else if (result?.immune) {
            ui.notifications.info(game.i18n.format("MGT2.Actor.robot.IonImmune", { name: actor.name }));
        }
        // HG folio 30, one scale up: the hit moves no hull damage at all — it comes off Power
        // and off the computer bandwidth, both of which the ship's own sheet then prints.
        if (result?.disrupted) {
            ui.notifications.info(game.i18n.format("MGT2.Actor.vehicle.IonDisrupted",
                { name: actor.name, armour: result.armour }));
        }
        if (result?.hardened) {
            ui.notifications.info(game.i18n.format("MGT2.Actor.spacecraft.IonImmune", { name: actor.name }));
        } else if (result?.ion > 0) {
            const lasting = (payload.effect ?? 0) >= 6;
            ui.notifications.info(game.i18n.format(
                lasting ? "MGT2.Actor.spacecraft.IonDrainRounds" : "MGT2.Actor.spacecraft.IonDrain",
                { name: actor.name, n: result.ion }));
        }
        if (payload.radiation) await ChatHelper.#applyRadiation(actor, payload.scale);
        if (payload.hazards?.length) await actor.system.applyHazards(payload.hazards, payload.sourceName);
        await ChatHelper.#postCriticals(actor, payload, result);
        return result;
    }

    /**
     * Core folio 140 and 169: a hit with Effect 6+ that wounds raises a critical at Effect − 5, and each 10% of Hull
     * lost one at Severity 1; VH2026 p.6 raises one at its own severity. The location is the referee's 2D roll.
     */
    static async #postCriticals(actor, payload, result) {
        if ( !["spacecraft", "vehicle"].includes(actor?.type) || !result ) return;
        const lines = [];
        if ( actor.system.runs2026 ) {
            if ( result.criticalSeverity > 0 ) {
                lines.push(game.i18n.format("MGT2.Chat.Damage.CriticalRaised", { name: actor.name, severity: result.criticalSeverity }));
            }
        } else {
            const effect = payload.critEffect ?? payload.effect ?? 0;
            if ( (result.wound > 0) && (effect >= 6) ) {
                lines.push(game.i18n.format("MGT2.Chat.Damage.CriticalRaised",
                    { name: actor.name, severity: Math.min(6, effect - 5) }));
            }
            if ( result.crossings > 0 ) {
                lines.push(MGT2Helper.plural("MGT2.Chat.Damage.SustainedRaised", result.crossings,
                    { name: actor.name, n: result.crossings }));
            }
        }
        if ( !lines.length ) return;
        const escape = foundry.utils.escapeHTML;
        await ChatMessage.create({
            speaker: ChatMessage.getSpeaker({ actor }),
            whisper: ChatMessage.getWhisperRecipients("GM").map(user => user.id),
            content: `<div class="mgt2 card">${lines.map(line => `<p class="bare">${escape(line)}</p>`).join("")}</div>`
        });
    }

    /** The winner's menu. */
    static async _resolveGrapple(message, event) {
        event.preventDefault();
        event.stopPropagation();
        const grapple = message.flags?.mgt2?.grapple;
        if (!grapple) return;

        const picked = await CharacterPrompts.openGrapple(grapple);
        const rule = MGT2.Grapple.outcomes[picked?.outcome];
        if (!rule) return;

        const metre = game.i18n.localize(MGT2.MetricRange.meter).toLowerCase();
        const lines = [game.i18n.format("MGT2.Grapple.Won",
            { winner: grapple.winner, effect: MGT2Helper.signed(grapple.effect, "+0") })];
        const rolls = [];
        let wound = null;

        // "Throw an opponent 1D metres, causing 1D damage" — two separate dice, and only the second
        // is the one anybody applies.
        if (rule.distance) {
            const thrown = await new Roll(MGT2Helper.damageFormula(rule.distance)).roll();
            rolls.push(thrown);
            lines.push(game.i18n.format("MGT2.Grapple.Thrown", { distance: thrown.total, unit: metre }));
        }
        if (rule.damage) {
            const rolled = await new Roll(MGT2Helper.damageFormula(rule.damage)).roll();
            rolls.push(rolled);
            wound = rolled.total;
        }
        // "Inflict damage equal to 2 + the Effect of the Melee check." A win can still be a failure
        // against a difficulty, so the sum is floored: no outcome of this menu heals anybody.
        if (rule.base !== undefined) {
            wound = Math.max(0, rule.base + grapple.effect);
            lines.push(game.i18n.localize("MGT2.Grapple.NoArmour"));
        }
        if (rule.metres) lines.push(game.i18n.format("MGT2.Grapple.Dragged", { metres: rule.metres, unit: metre }));
        // "If the Effect is 6+, they may take their opponent's weapon."
        if (rule.takes !== undefined) {
            lines.push(game.i18n.localize(
                (grapple.effect >= rule.takes) ? "MGT2.Grapple.Taken" : "MGT2.Grapple.Held"));
        }
        if (rule.attack) lines.push(game.i18n.localize("MGT2.Grapple.WeaponAttack"));
        if (rule.ends) lines.push(game.i18n.localize("MGT2.Grapple.Ends"));

        const chatData = {
            author: game.user.id,
            speaker: message.speaker
        };
        // The wound rides the same flag every other damage offer does, so the existing Apply button
        // resolves it against whichever token the referee has selected.
        const card = {
            roll: (wound > 0) ? rolls.at(-1) ?? null : null,
            showButtons: true,
            rollTypeName: game.i18n.localize("MGT2.Grapple.Title"),
            rollObjectName: game.i18n.localize(rule.label),
            lines
        };
        if (wound > 0) card.applyLabel = game.i18n.format("MGT2.Grapple.Apply", { amount: wound });

        chatData.content = await renderRollCard(card);
        if (wound > 0) {
            chatData.flags = { mgt2: { apply: { total: wound, ignoreArmour: rule.ignoreArmour === true } } };
        }
        if (rolls.length > 0) chatData.rolls = rolls;
        return getDocumentClass("ChatMessage").create(chatData);
    }

    /**
     * Core folio 79: "the target will receive 2D x 20 rads, multiplied by three for Spacecraft
     * scale weapons".
     */
    static async #applyRadiation(actor, scale) {
        const source = MGT2.RadiationSources.weapon;
        const roll = await new Roll((scale === "spacecraft") ? source.spacecraft : source.formula).roll();
        return ChatHelper.resolveExposure(actor, { dose: roll.total, roll });
    }

    /**
     * One exposure, read the way folio 81 reads it: the immediate column against this dose, the
     * permanent one against the running total.
     * @param {object} exposure   `{dose, roll}` — the dose before the armour deduction
     */
    static async resolveExposure(actor, { dose, roll = null }) {
        if ((dose <= 0) || !Rules.on("radiation") || (typeof actor.system.applyRadiation !== "function")) return;
        const protection = actor.system.radiationProtection;
        const applied = await actor.system.applyRadiation(dose - protection);
        if (!applied) {
            return ChatHelper.postRadiation(actor,
                MGT2Helper.plural("MGT2.Radiation.Absorbed", dose, { dose, protection }), roll);
        }

        const parts = [MGT2Helper.plural("MGT2.Radiation.Dose", applied.dose, applied)];
        if (applied.immediate?.damage) {
            const damage = await new Roll(MGT2Helper.damageFormula(applied.immediate.damage)).roll();
            // Read off the actor, never off a model held across the write above: an update replaces
            // `actor.system` with a fresh instance, and the old one still answers with the END the
            // cumulative penalty has just taken away.
            await actor.system.applyDamage(damage.total, { raw: true });
            parts.push(game.i18n.format("MGT2.Radiation.Immediate",
                { formula: applied.immediate.damage, points: damage.total }));
        }
        if (applied.immediate?.condition) parts.push(game.i18n.localize(applied.immediate.condition));
        // Stated only when it moved: the penalty is a standing figure the sheet already prints.
        if (applied.after?.endurance !== applied.before?.endurance) {
            parts.push(game.i18n.format("MGT2.Radiation.Permanent",
                { endurance: MGT2Helper.signed(applied.after.endurance) }));
        }
        // A sub-type whose ladder is not folio 81's says so in sentences of its own: RH folio 106
        // prices a robot's brain in INT and Bandwidth, and has no immediate column at all.
        parts.push(...(applied.lines ?? []));
        return ChatHelper.postRadiation(actor, parts.join(" · "), roll);
    }

    /** A dose is not a recovery, so the card names itself; everything else about it is the same. */
    static postRadiation(actor, message, roll = null) {
        return ChatHelper.postRecovery(actor, "MGT2.Radiation.Exposure", message, roll, "MGT2.Actor.Rads");
    }

    /** A repair card's two buttons answer to the ship's owner and nobody else. */
    static #wireRepair(message, html) {
        const payload = message.flags?.mgt2?.repair;
        let ship = null;
        try { ship = payload?.ship ? foundry.utils.fromUuidSync(payload.ship) : null; } catch { ship = null; }
        const buttons = [html.querySelector('button[data-action="repairApply"]'),
            html.querySelector('button[data-action="repairKeep"]')];
        for (const button of buttons.filter(Boolean)) {
            if (!ship?.isOwner) {
                stripCardButton(button);
                continue;
            }
            button.addEventListener("click", async event => {
                event.preventDefault();
                event.stopPropagation();
                const apply = button.dataset.action === "repairApply";
                // A second click lands before the first one's write; the guard on the severity cannot see it.
                button.disabled = true;
                let result;
                try { result = await (apply ? ship.system.applyRepair(payload) : ship.system.keepWorking(payload)); }
                finally { button.disabled = false; }
                const location = game.i18n.localize(MGT2.ShipCriticals[payload.location]?.label ?? "");
                if (result.refused) return ui.notifications.warn(result.refused);
                if (result.hours) {
                    return ui.notifications.info(MGT2Helper.plural("MGT2.Repair.PatchedOn", result.hours,
                        { location, count: result.hours }));
                }
                return ui.notifications.info(apply
                    ? game.i18n.format("MGT2.Repair.Repaired", { location, tons: result.tons })
                    : game.i18n.format("MGT2.Repair.Working", { location, dm: MGT2Helper.signed(result.attempts) }));
            });
        }
    }

    /** The card knows the Effect; who was treated is the referee's pick, as it is for damage. */
    static async _applyChatCardFirstAid(message, event) {
        event.preventDefault();
        event.stopPropagation();
        const points = message.flags?.mgt2?.firstAid?.points;
        if (!points) return;
        for (const token of ChatHelper.#targets()) await ChatHelper.applyFirstAid(token.actor, points);
    }

    /** Core p.82: the Effect of a Medic check, minimum one point, once only. */
    static applyFirstAid(actor, points) {
        if (actor.system.states?.firstAidUsed) {
            return ui.notifications.warn(game.i18n.format("MGT2.Recovery.AlreadyApplied", { name: actor.name }));
        }
        return ChatHelper.applyRestore(actor, {
            procedure: "MGT2.Recovery.FirstAid",
            points: Math.max(1, points),
            spendFirstAid: true,
            conditions: [
                game.i18n.localize("MGT2.Recovery.NeedEquipment"),
                game.i18n.localize("MGT2.Recovery.WithinMinute")
            ]
        });
    }

    /** Hand the referee a pool and let them place it. */
    static async applyRestore(actor, { procedure, points, conditions = [], spendFirstAid = false }) {
        const system = actor.system;
        const rows = system.damagedLinks.map(key => ({
            key, label: MGT2.Characteristics[key] ?? MGT2.DamageTracks[key] ?? key,
            damage: system.characteristics[key].damage
        }));
        if (rows.length === 0) {
            return ui.notifications.warn(game.i18n.format("MGT2.Recovery.Undamaged", { name: actor.name }));
        }

        const distribution = await CharacterPrompts.openDistribution({
            title: procedure, points, rows, conditions, opening: system.fillInOrder(points)
        });
        if (!distribution) return;

        // The procedure was carried out the moment it was confirmed, whatever the referee then
        // chose to place — so that is what spends the one attempt the rule allows.
        const extra = spendFirstAid ? { states: { firstAidUsed: true } } : {};
        const healed = await actor.system.applyHeal(distribution, extra);
        return ChatHelper.postRecovery(actor, procedure, ChatHelper.restoredMessage(healed, distribution));
    }

    /** What actually landed, per characteristic — the total alone where the rule divided nothing. */
    static restoredMessage(healed, distribution) {
        const detail = Object.entries(distribution ?? {})
            .filter(([, points]) => points > 0)
            .map(([key, points]) => `${game.i18n.localize(MGT2.Characteristics[key] ?? MGT2.DamageTracks[key] ?? key)} ${points}`)
            .join(" · ");
        return detail
            ? game.i18n.format("MGT2.Recovery.Restored", { points: healed, detail })
            : game.i18n.format("MGT2.Recovery.RestoredPlain", { points: healed });
    }

    /** One compact card per procedure, so a day of healing leaves a trace the table can read back. */
    static async postRecovery(actor, procedure, message, roll = null, title = "MGT2.Recovery.Title") {
        const chatData = {
            author: game.user.id,
            speaker: ChatMessage.getSpeaker({ actor }),
            content: await renderRollCard({
                roll,
                rollTypeName: game.i18n.localize(title),
                rollObjectName: game.i18n.localize(procedure),
                lines: [message]
            })
        };
        return roll ? roll.toMessage(chatData) : getDocumentClass("ChatMessage").create(chatData);
    }
}
