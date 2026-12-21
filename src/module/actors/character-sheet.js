import { ChatHelper } from "../chatHelper.js";
import { checkOf } from "../chat-message.js";
import { Checks, renderRollCard } from "../checks.js";
import { BenefitPicker } from "../benefit-picker.js";
import { CompendiumExplorer } from "../compendium-explorer.js";
import { Chargen } from "../chargen.js";
import { Package } from "../chargen-close.js";
import { Grants } from "../chargen-grants.js";
import { CreationCharacteristics } from "../chargen-characteristics.js";
import { ChargenScreen } from "../chargen-screen.js";
import { ChargenTerm } from "../chargen-term.js";
import { Muster } from "../chargen-muster.js";
import { MGT2 } from "../config.js";
import { CreditSplit } from "../credit-split.js";
import { EFFECT_ACTIONS, prepareEffects } from "../effects.js";
import { MGT2Helper } from "../helper.js";
import { copyItemWithContents, fitsWeapon, isAccessory, secondaryRefused } from "../item.js";
import { Magazines } from "../magazines.js";
import { Purchase } from "../purchase.js";
import { RollPromptHelper } from "../roll-prompt.js";
import { GuideButtonMixin } from "../guide.js";
import { Rules } from "../rules.js";
import { SheetModeMixin } from "../sheet-mode.js";
import { FOLLOW_COMBAT_SETTING, SkillNames } from "../skill-views.js";
import { appendTraitText, bindTraitInput, formatTrait, hazardTraits, notifyReplaced, prepareTraitBlock,
  refreshTraitNumbers, traitConditional, traitGloss } from "../traits.js";
import { CharacterPrompts } from "./character-prompts.js";
import { MGT2Combatant } from "../combatant.js";
import { NpcData } from "./npc-data.js";

const { HandlebarsApplicationMixin } = foundry.applications.api;
const { ActorSheetV2 } = foundry.applications.sheets;
const { DragDrop } = foundry.applications.ux;

const PARTS_PATH = "systems/mgt2/templates/actors";

const SKILL_PARTIALS = ["skill-level", "skill-unskilled", "skill-views", "skill-unheld"].map(name => `${PARTS_PATH}/parts/${name}.html`);

/** The gear tables the Traveller's and the NPC's inventories share, with the rows they include. */
const GEAR_PARTIALS = ["gear-equipment", "gear-items", "gear-computers", "gear-softwares", "gear-augments", "withheld-case",
  "host-badge", "host-software", "row-controls"].map(name => `${PARTS_PATH}/parts/${name}.html`);

const sameSkill = (a, b) => MGT2Helper.skillKey(a) === MGT2Helper.skillKey(b);

// The header pill's colour for an NPC's attitude; an unlisted one stays neutral.
const ATTITUDE_TONES = Object.freeze({ Hostile: "bad", Unfriendly: "warn", Friendly: "good", Helpful: "good" });

/** The Traveller character sheet. @extends {ActorSheetV2} */
export class TravellerActorSheet extends GuideButtonMixin(SheetModeMixin(HandlebarsApplicationMixin(ActorSheetV2))) {

  /** @inheritDoc */
  static GUIDE_TOPIC = "character";

  /**
   * The Item types this sheet accepts on a drop, declared so a subclass can say what it takes
   * instead of the inventory's list being the system's.
   * @type {Set<string>}
   */
  static DROP_ITEM_TYPES = new Set(["armor", "weapon", "ammunition", "computer", "container", "item",
    "equipment", "drug"]);

  /** Types with placement of their own, handled before the inventory branch below. */
  static DROP_ITEM_SIMPLE = new Set(["contact", "disease", "career", "talent", "species"]);

  /** Whether a weapon dropped on a weapon's row is fitted as its secondary; a vehicle's mounts hold several instead. */
  static SECONDARIES = true;

  /** Whether a skill group dropped here grants its skills. */
  static TAKES_SKILLSET = true;

  /** The part holding the Skills block, redrawn alone when its view changes. */
  static SKILLS_PART = "skills";

  /** @inheritDoc */
  static DEFAULT_OPTIONS = {
    classes: ["mgt2", "actor", "character", "nopad"],
    position: { width: 860, height: 760 },
    window: { resizable: true },
    form: { submitOnChange: true, closeOnSubmit: false },
    actions: {
      containerCreate: TravellerActorSheet.#onContainerCreate,
      containerEdit: TravellerActorSheet.#onContainerEdit,
      containerDelete: TravellerActorSheet.#onContainerDelete,
      itemCreate: TravellerActorSheet.#onItemCreate,
      itemEdit: TravellerActorSheet.#onItemEdit,
      itemDelete: TravellerActorSheet.#onItemDelete,
      itemEquip: TravellerActorSheet.#onItemEquip,
      itemPower: TravellerActorSheet.#onItemPower,
      itemStorageIn: TravellerActorSheet.#onItemStorageIn,
      itemStorageOut: TravellerActorSheet.#onItemStorageOut,
      softwareEject: TravellerActorSheet.#onSoftwareEject,
      itemUnfit: TravellerActorSheet.#onItemUnfit,
      applyDamage: TravellerActorSheet.#onApplyDamage,
      openDamage: TravellerActorSheet.#onOpenDamage,
      editStun: TravellerActorSheet.#onEditStun,
      restHour: TravellerActorSheet.#onRestHour,
      firstAid: TravellerActorSheet.#onFirstAid,
      firstAidReset: TravellerActorSheet.#onFirstAidReset,
      surgery: TravellerActorSheet.#onSurgery,
      medicalCare: TravellerActorSheet.#onMedicalCare,
      naturalHealing: TravellerActorSheet.#onNaturalHealing,
      mentalHealing: TravellerActorSheet.#onMentalHealing,
      psiRest: TravellerActorSheet.#onPsiRest,
      revive: TravellerActorSheet.#onRevive,
      radiation: TravellerActorSheet.#onRadiation,
      lossAdd: TravellerActorSheet.#onLossAdd,
      lossDelete: TravellerActorSheet.#onLossDelete,
      trainingWeek: TravellerActorSheet.#onTrainingWeek,
      trainingCheck: TravellerActorSheet.#onTrainingCheck,
      trainingOpen: TravellerActorSheet.#onTrainingOpen,
      chargenOpen: TravellerActorSheet.#onChargenOpen,
      rollCharacteristics: TravellerActorSheet.#onRollCharacteristics,
      roll: TravellerActorSheet.#onRoll,
      openConfig: TravellerActorSheet.#onOpenConfig,
      openCharacteristic: TravellerActorSheet.#onOpenCharacteristic,
      hitsFromCharacteristics: TravellerActorSheet.#onHitsFromCharacteristics,
      traitDelete: TravellerActorSheet.#onTraitDelete,
      openEditor: TravellerActorSheet.#onOpenEditor,
      speciesFind: TravellerActorSheet.#onSpeciesFind,
      benefitAdd: TravellerActorSheet.#onBenefitAdd,
      benefitRedeem: TravellerActorSheet.#onBenefitRedeem,
      benefitDelete: TravellerActorSheet.#onBenefitDelete,
      creditTransfer: TravellerActorSheet.#onCreditTransfer,
      skillView: TravellerActorSheet.#onSkillView,
      combatMark: TravellerActorSheet.#onCombatMark,
      skillAdd: TravellerActorSheet.#onSkillAdd,
      ...EFFECT_ACTIONS
    }
  };

  /**
   * Parts render in this order but are positioned by grid area, so the five sidebar panels share
   * one cell and only the active one occupies it.
   * @inheritDoc
   */
  static PARTS = {
    header: { template: `${PARTS_PATH}/parts/header.html` },
    characteristics: {
      template: `${PARTS_PATH}/parts/characteristics.html`,
      templates: [`${PARTS_PATH}/parts/characteristic.html`]
    },
    nav: { template: `${PARTS_PATH}/parts/nav.html`, templates: [`${PARTS_PATH}/parts/tabs-nav.html`] },
    health: {
      template: `${PARTS_PATH}/tabs/health.html`,
      templates: [`${PARTS_PATH}/parts/row-controls.html`],
      scrollable: [""]
    },
    skills: {
      template: `${PARTS_PATH}/tabs/skills.html`,
      templates: [`${PARTS_PATH}/parts/row-controls.html`, `${PARTS_PATH}/parts/species.html`,
        "systems/mgt2/templates/items/blocks/traits.html", ...SKILL_PARTIALS],
      scrollable: [""]
    },
    inventory: {
      template: `${PARTS_PATH}/tabs/inventory.html`,
      templates: [`${PARTS_PATH}/parts/tabs-nav.html`, ...GEAR_PARTIALS],
      scrollable: ['.tab[data-group="inventory"].active']
    },
    relations: {
      template: `${PARTS_PATH}/tabs/relations.html`,
      templates: [`${PARTS_PATH}/parts/row-controls.html`],
      scrollable: [""]
    },
    biography: { template: `${PARTS_PATH}/tabs/biography.html` },
    effects: {
      template: `${PARTS_PATH}/tabs/effects.html`,
      templates: ["systems/mgt2/templates/items/blocks/effects.html"],
      scrollable: [""]
    },
    footer: { template: `${PARTS_PATH}/parts/footer.html` }
  };

  /** @inheritDoc */
  static TABS = {
    sidebar: {
      initial: "health",
      tabs: [
        { id: "health", cssClass: "item tab-select", icon: "fa-solid fa-heart-pulse", label: "MGT2.Actor.Health" },
        { id: "skills", cssClass: "item tab-select", icon: "fa-solid fa-head-side", label: "MGT2.Actor.TabSkills" },
        { id: "inventory", cssClass: "item tab-select", icon: "fa-solid fa-briefcase-blank", label: "MGT2.Actor.Inventory" },
        { id: "relations", cssClass: "item tab-select", icon: "fa-solid fa-users", label: "MGT2.Actor.Contacts" },
        { id: "biography", cssClass: "item tab-select", icon: "fa-solid fa-book-user", label: "MGT2.Actor.Biography" },
        { id: "effects", cssClass: "item tab-select", icon: "fa-solid fa-person-rays", label: "MGT2.Effects.Title" }
      ]
    },
    inventory: {
      initial: "onhand",
      tabs: [
        { id: "onhand", cssClass: "item tab-select", icon: "fa-solid fa-person-walking-luggage", label: "MGT2.Items.OnHand" },
        { id: "storage", cssClass: "item tab-select", icon: "fa-solid fa-treasure-chest", label: "MGT2.Items.Storage" },
        { id: "finance", cssClass: "item tab-select", icon: "fa-solid fa-credit-card", label: "MGT2.Actor.Finance" }
      ]
    }
  };

  /** Which parts a change to these paths can affect. First match wins, so a longer prefix is listed above the one it extends. */
  static #PARTS_BY_PATH = [
    // An Armour trait adds to the Protection the header and the armour rows show.
    ["system.traits", ["skills", "header", "inventory"]],
    // The encumbrance cap in the footer is STR + END, so a score reaches it too, and the recovery
    // block reads the wound.
    ["system.characteristics", ["characteristics", "header", "footer", "health", "inventory"]],
    ["system.biography", ["biography"]],
    ["system.entitlements", ["inventory"]],
    ["system.finance", ["inventory"]],
    // A species modifier can depend on sex.
    ["system.personal", ["header", "skills", "characteristics", "footer", "health"]],
    ["system.health", ["health", "header", "characteristics", "footer"]],
    ["system.config", ["characteristics", "skills", "header", "health"]],
    ["system.states", ["header", "health"]],
    ["system.stun", ["header"]],
    ["system.training", ["skills"]],
    ["system.combatSkills", ["skills"]],
    ["system.notes", ["biography"]],
    ["name", ["header"]],
    ["img", ["header"]]
  ];

  /**
   * The sheet marks its draggable rows with `.drag-item-list` rather than the core `.draggable`, so
   * the inherited DragDrop instance is replaced wholesale (the parent's backing field is private).
   * @type {DragDrop}
   */
  get _dragDrop() {
    return this.#dragDrop ??= new DragDrop.implementation({
      dragSelector: ".drag-item-list",
      permissions: {
        dragstart: this._canDragStart.bind(this),
        drop: this._canDragDrop.bind(this)
      },
      callbacks: {
        dragstart: this._onDragStart.bind(this),
        dragover: this._onDragOver.bind(this),
        drop: this._onDrop.bind(this)
      }
    });
  }

  /** @type {DragDrop|null} */
  #dragDrop = null;

  /**
   * Which container the Storage tab filters on, and which one items are dropped into.
   * @type {{view: string, dropIn: string}}
   */
  get viewState() {
    const stored = game.user.getFlag("mgt2", `containers.${this.actor.id}`) ?? {};
    // A container deleted from its own row leaves its id behind.
    const held = id => ((this.actor.items.get(id)?.type === "container") ? id : "");
    return { view: held(stored.view), dropIn: held(stored.dropIn) };
  }

  async setViewState(changes) {
    const current = this.viewState;
    const next = { ...current, ...changes };
    if ( (next.view === current.view) && (next.dropIn === current.dropIn) ) return;
    await game.user.setFlag("mgt2", `containers.${this.actor.id}`, next);
    // Nothing on the document changed, so nothing else would redraw the filtered list.
    return this.render();
  }

  /** @type {object} */
  #pendingViewState = {};

  /**
   * `_prepareSubmitData` validates with `clean: {copy: false}`, which strips everything outside the
   * document schema in place — so the view fields have to be lifted out here, before that runs.
   * @inheritDoc
   */
  _processFormData(event, form, formData) {
    const submitData = super._processFormData(event, form, formData);
    this.#pendingViewState = {};
    for ( const [field, key] of [["containerView", "view"], ["containerDropIn", "dropIn"]] ) {
      if ( !(field in submitData) ) continue;
      this.#pendingViewState[key] = submitData[field];
      delete submitData[field];
    }
    // The chip row lets a printed parameter be retyped; the number a rule reads follows from it.
    refreshTraitNumbers(submitData.system?.traits);
    return submitData;
  }

  /** @inheritDoc */
  async _processSubmitData(event, form, submitData, options = {}) {
    const view = this.#pendingViewState;
    this.#pendingViewState = {};
    const result = await super._processSubmitData(event, form, submitData, options);
    if ( !foundry.utils.isEmpty(view) ) await this.setViewState(view);
    return result;
  }

  /** Re-render only the parts a change can reach. @inheritDoc */
  _configureRenderOptions(options) {
    super._configureRenderOptions(options);
    if ( options.isFirstRender || !options.renderContext ) return;
    const affected = TravellerActorSheet.#affectedParts(options);
    if ( affected ) options.parts = options.parts.filter(p => affected.has(p));
  }

  /**
   * @param {object} options   Render options carrying `renderContext` and `renderData`
   * @returns {Set<string>|null}   The parts to render, or null to render all of them
   */
  static #affectedParts(options) {
    // Any item change can move a weight, the armour total, one of the lists or an effect's gate.
    if ( /^(create|update|delete)items$/.test(options.renderContext) ) {
      return new Set(["header", "characteristics", "health", "skills", "inventory", "relations", "effects",
        "footer"]);
    }
    if ( options.renderContext !== "updateActor" ) return null;

    const parts = new Set();
    for ( const path of Object.keys(foundry.utils.flattenObject(options.renderData ?? {})) ) {
      if ( path.startsWith("_") ) continue;   // _id, _stats
      const match = TravellerActorSheet.#PARTS_BY_PATH.find(([prefix]) => path.startsWith(prefix));
      if ( !match ) return null;              // unmapped: fall back to a full render
      for ( const part of match[1] ) parts.add(part);
    }
    return parts;
  }

  /** @inheritDoc */
  async _prepareContext(options) {
    const context = await super._prepareContext(options);

    // Two tab groups: ApplicationV2 only auto-prepares when there is exactly one.
    context.tabs = {
      sidebar: this._prepareTabs("sidebar"),
      inventory: this._prepareTabs("inventory")
    };
    context.enriched = await MGT2Helper.enrichFields(this.actor, ["biography", "notes", "description"]);

    return Object.assign(context, this.#prepareViewModel());
  }

  /**
   * One presentation object per item, referencing the live prepared document rather than a copy of
   * it.
   * @returns {object}
   */
  #itemView(item) {
    const view = { _id: item.id, name: item.name, img: item.img, type: item.type, system: item.system };
    // A skill row prints its level in a cell of its own, so it takes the roll's own name without it
    // — composing one from the speciality would state it twice on a pack Item already named for it.
    if ( item.type === "talent" ) {
      view.rollName = item.getRollDisplay(false);
      view.pips = Array.fromRange(4).map(index => index < (item.system.level ?? 0));
      // The edit-mode input writes the base, so an Active Effect's raise is never stored back.
      view.storedLevel = item._source.system.level;
    }
    return view;
  }

  static #weaponRow(view) {
    const effective = view.system.effective;
    view.range = effective.range.isMelee ? game.i18n.localize("MGT2.Melee") : MGT2Helper.getRangeDisplay(effective.range);
    view.traitList = effective.traits.map(formatTrait);
    const code = view.system.powerCode;
    if (code) view.power = game.i18n.format("MGT2.Items.PowerCode", { code });
    if (view.traitList.length > 0) view.subInfo = view.traitList.join(", ");
  }

  /** The header's reading of worn conditional armour: each Protection a single damage type meets. */
  #protectionVs() {
    const system = this.actor.system;
    const plain = system.protectionAgainst();
    const byScore = new Map();
    for ( const type of Object.keys(MGT2.DamageTypes) ) {
      const score = system.protectionAgainst({ damageType: [type] });
      if ( score !== plain ) byScore.set(score, [...(byScore.get(score) ?? []), type]);
    }
    return Array.from(byScore, ([protection, damageType]) => MGT2Helper.protectionVs({ protection, damageType }))
      .join(" · ");
  }

  /**
   * The creation strip: a state notice, so it stands in both modes and for an owner only.
   * @returns {{resume: boolean, term: string, step: string}|null}
   */
  #prepareChargenNotice() {
    if ( !this.actor.isOwner ) return null;
    if ( !Chargen.isInCreation(this.actor) ) return Chargen.isBlank(this.actor) ? { resume: false } : null;
    const state = Chargen.read(this.actor);
    return {
      resume: true,
      term: game.i18n.format("MGT2.Chargen.Screen.Term", { n: state.term }),
      step: state.step ? game.i18n.localize(MGT2.CreationSteps[ChargenTerm.current(this.actor)]) : ""
    };
  }

  /**
   * The characteristics as an ordered list — the roster's order, which is the one the rulebook
   * prints and players read everywhere else.
   * @returns {object[]}
   */
  #prepareCharacteristics() {
    const schema = this.actor.system.schema.fields.characteristics.fields;
    const named = this.actor.system.characteristicNames ?? {};

    return this.actor.system.characteristicKeys.map(key => {
      const c = this.actor.system.characteristics[key];
      return {
        key,
        // A species name is a literal, and `localize` hands back what it cannot find.
        label: named[key]?.label || TravellerActorSheet.#linkLabel(key),
        short: named[key]?.short || `MGT2.Characteristics.${key}.short`,
        fields: schema[key].fields,
        base: c.base, damage: c.damage, value: c.value, max: c.max, dm: c.dm,
        // Both halves: the actor's own flag, and whether the world has adopted the rule that makes
        // this characteristic exist.
        show: this.actor.system.isCharacteristicShown(key),
        modifier: c.auto + c.effect,
        track: (key === "hits") && this.actor.system.hitsRuleApplies,
        percent: c.max > 0 ? Math.round((c.value / c.max) * 100) : 0,
        hurt: c.damage > 0,
        depleted: c.max > 0 && c.value <= 0,
        ...this.#enhancedView(key, c),
        // The roll target is the DM itself, so its tooltip states what clicking it will roll.
        formula: MGT2Helper.showFormula(`2D${MGT2Helper.signed(c.dm, "")}`)
      };
    });
  }

  /** Core p.102: the armour's score, printed beside the wearer's own that damage still reads. */
  #enhancedView(key, c) {
    if ( !Number.isFinite(c.enhanced) || (c.enhanced === c.value) ) return { enhanced: null };
    const armour = this.actor.system.armourBoosts?.[key]?.armour ?? [];
    return { enhanced: c.enhanced, enhancedTip: game.i18n.format("MGT2.Actor.EnhancedBy",
      { score: c.enhanced, armour: armour.join(", "), own: c.value }) };
  }

  /**
   * Sort the actor's items into the collections consumed by the sheet template.
   * @returns {object}   The render context
   */
  #prepareViewModel() {
    const actor = this.actor;
    const settings = {
      weightUnit: MGT2Helper.getWeightLabel(),
      usePronouns: game.settings.get("mgt2", "usePronouns"),
      useGender: game.settings.get("mgt2", "useGender"),
      showLife: game.settings.get("mgt2", "showLife")
    };

    // Three groups, by behaviour: the damage chain, the psionic reserve, and the constants — which
    // deplete for nobody, so the template gives them the same row without a gauge.
    const characteristics = this.#prepareCharacteristics();
    const byKey = new Map(characteristics.map(c => [c.key, c]));
    const chain = actor.system.damageChain;
    const psionic = actor.system.config.psionic ? byKey.get("psionic") : null;
    const hits = actor.system.hitsRuleApplies ? byKey.get("hits") : null;

    const model = {
      name: actor.name,
      img: actor.img,
      system: actor.system,
      systemFields: actor.system.schema.fields,
      isGM: game.user.isGM,
      canGive: actor.isOwner,
      chargen: this.#prepareChargenNotice(),
      settings,
      initiative: actor.system.initiative,
      characteristics,
      // Rows stay in the roster's order — players read the six in one fixed sequence, and a chain
      // edit must not move them.
      damageTrack: characteristics.filter(c => c.show && chain.includes(c.key)),
      chainOrder: chain.map(key => byKey.get(key)).filter(c => c?.show),
      psionic: psionic?.show ? psionic : null,
      statics: characteristics.filter(c => c.show && (c.key !== "psionic") && (c !== hits) && !chain.includes(c.key)),
      // The world's Hits rule: the pool's row while it is empty, and STR + DEX + END beside it.
      hitsPool: hits && {
        inForce: actor.system.hitsInForce,
        row: hits,
        sumLabel: MGT2.PhysicalCharacteristics.map(key => game.i18n.localize(byKey.get(key).short)).join(" + "),
        sum: actor.system.hitsFromCharacteristics
      },
      // The per-actor flag under the world's rule: with psionics not adopted the section is not drawn.
      showPsionicTalents: Rules.on("psionics") && (actor.system.config.psionic === true)
    };

    // One view per item, created once so that the container and computer entries keep their
    // identity between the two passes below.
    const views = new Map();
    for (const item of actor.items) views.set(item.id, this.#itemView(item));

    // `hosts` is every view software can be loaded onto; `computers` is the subset that renders as
    // its own row group.
    const weapons = [], armors = [], augments = [], computers = [], hosts = [], softwares = [];
    const items = [], equipments = [], containerItems = [], careers = [];
    const skills = [], psionics = [], diseases = [], wounds = [], contacts = [];
    const actorContainers = [];

    for (const v of views.values()) {
      if (v.type === "container") {
        actorContainers.push(v);
      } else if (MGT2Helper.runsSoftware(v)) {
        if (v.type === "computer") computers.push(v);
        hosts.push(v);
        v.subItems = [];
        // A flag, not `subItems.length`: Handlebars reads an empty array as false, and an empty host still draws.
        v.hostsSoftware = true;
        // The ratio reddens for the two rules that are about it — the Bandwidth sum and folio 110's
        // one package at Processing 0. A package the host's TL cannot run marks itself instead: the
        // number beside it is honest, and colouring it would name the wrong culprit.
        if ((v.system.overload === true) || (v.system.overCrowded === true)) v.overloadClass = "computer-overload";
      }
    }

    actorContainers.sort(MGT2Helper.compareByName);
    const containerIndex = new Map(actorContainers.map(c => [c._id, c]));
    // A player is shown nothing a lock holds, at any depth: no row, and no container's name.
    const withholds = c => Boolean(c) && !game.user.isGM && (actor.items.get(c._id)?.isLocked === true);
    const parentOf = c => containerIndex.get(c?.system.container?.id);
    const shownContainers = actorContainers.filter(c => !withholds(parentOf(c)));

    // The picker reads `display`, so the every-container entry carries one.
    const everyContainer = game.i18n.localize("MGT2.Items.SelectAll");
    const containers = [{ name: everyContainer, display: everyContainer, _id: "" }].concat(shownContainers);
    for (const c of actorContainers) {
      if (c.system.weight > 0) {
        c.weight = MGT2Helper.formatWeight(c.system.weight);
        c.display = c.name.length > 12 ? `${c.name.substring(0, 12)}... (${c.weight})` : `${c.name} (${c.weight})`;
      } else {
        c.display = c.name.length > 12 ? `${c.name.substring(0, 12)}...` : c.name;
      }

      if (c.system.onHand === true) c.subItems = [];
    }

    const { view: storedView, dropIn: dropInId } = this.viewState;
    const viewId = withholds(parentOf(containerIndex.get(storedView))) ? "" : storedView;
    const currentContainerView = containerIndex.get(viewId);
    model.containerView = currentContainerView;
    model.containerShowAll = viewId === "";
    // With every container shown there is none to ask for the total, and asking nothing read 0
    // under a list of rows.
    // A locked case weighs what it weighs: the lock withholds the CONTENTS below and never the mass,
    // which the picker above already prints to every viewer and the single-container total never hid.
    model.containerWeight = model.containerShowAll
      ? MGT2Helper.roundWeight(actorContainers.reduce((sum, c) =>
        c.system.container?.id ? sum : sum + c.system.weight, 0))
      : (currentContainerView?.system.weight ?? 0);
    model.containerViewId = viewId;
    model.containerDropInId = dropInId;

    // A fitted Item has no row of its own: an accessory is named on its weapon's, a weapon drawn under its primary's.
    const fitted = new Set();
    for (const item of actor.items) {
      const host = item.fittedHost;
      if (!host || !views.has(host.id)) continue;
      fitted.add(item.id);
      const view = views.get(item.id);
      const root = views.get(item.fittedRoot.id) ?? views.get(host.id);
      (root.fitted ??= []).push(view);
      if (item.type === "weapon") (root.secondaries ??= []).push(Object.assign(view, { hostName: host.name }));
      else (views.get(host.id).accessories ??= []).push(view);
    }

    for (const v of views.values()) {
      const sys = v.system;
      if (v.type === "weapon") TravellerActorSheet.#weaponRow(v);
      if (fitted.has(v._id)) continue;

      // `in`, not `hasOwn`: a container's weight is a getter, and it lives on the prototype.
      if (("weight" in sys) && sys.weight > 0) {
        const total = isNaN(sys.quantity) ? sys.weight : sys.weight * sys.quantity;
        v.weight = MGT2Helper.formatWeight(total);
      }
      if (v.fitted) v.weight = MGT2Helper.formatWeight(actor.items.get(v._id).getTotalWeight());

      // Item in storage
      if (Object.hasOwn(sys, "container") && sys.container.id) {
        const container = containerIndex.get(sys.container.id);
        if (container === undefined) { // container deleted
          if (model.containerShowAll) {
            v.containerName = "#deleted#";
            containerItems.push(v);
          }
          continue;
        }

        if (withholds(container)) continue;
        if (container.system.onHand === true) container.subItems.push(v);

        if (model.containerShowAll || viewId === sys.container.id) {
          v.containerName = container.name;
          // Only the referee reaches a locked case's rows, so only the referee's padlock reads this.
          v.containerLocked = container.system.locked === true;
          containerItems.push(v);
        }
        continue;
      }

      if (Object.hasOwn(sys, "equipped")) {
        v.canEquip = true;
        if (sys.equipped === true) v.toggleClass = "active";
      } else {
        v.canEquip = false;
      }

      switch (v.type) {
        case "equipment":
          if (sys.subType === "augment") augments.push(v);
          else equipments.push(v);
          break;

        case "armor":
          armors.push(v);
          if (sys.options?.length > 0) v.subInfo = sys.options.map(formatTrait).join(", ");
          v.conditional = MGT2Helper.protectionVs(sys.conditional);
          v.boosts = MGT2Helper.armourBoostLine(sys.characteristics);
          v.canPower = sys.powered === true;
          v.psionic = sys.psionic ? game.i18n.format("MGT2.Items.ArmourPsionicAdded",
            { value: sys.psionicProtection(actor.system.characteristics.psionic?.value) }) : "";
          break;

        case "computer":
          if (sys.options?.length > 0) v.subInfo = sys.options.map(formatTrait).join(", ");
          break;

        case "item":
          if (sys.subType !== "software") { items.push(v); break; }
          // Core folio 111's printed Bandwidth is part of the package's name: Intrusion/3.
          v.display = sys.software.bandwidth > 0 ? `${v.name} (${sys.software.bandwidth})` : v.name;
          {
            const host = sys.software.computerId ? hosts.find(x => x._id === sys.software.computerId) : undefined;
            if (withholds(host)) break;
            if (host) host.subItems.push(v);
            else softwares.push(v);
          }
          break;

        case "weapon": weapons.push(v); break;

        // Both are `PhysicalItemData` and both are in `DROP_ITEM_TYPES`, so with no case here a
        // dropped one landed on the actor and drew nowhere.
        case "drug":
        case "ammunition": items.push(v); break;

        case "career": careers.push(v); break;
        case "contact": contacts.push(v); break;

        case "disease":
          if (sys.subType === "wound") wounds.push(v);
          else diseases.push(v);
          break;

        case "talent":
          if (sys.subType === "skill") { skills.push(v); break; }
          if (MGT2Helper.hasValue(sys.psionic, "reach")) {
            v.reach = game.i18n.localize(`MGT2.PsionicReach.${sys.psionic.reach}`);
          }
          if (MGT2Helper.hasValue(sys.roll, "difficulty")) {
            v.difficulty = game.i18n.localize(`MGT2.Difficulty.${sys.roll.difficulty}`);
          }
          psionics.push(v);
          break;

        case "container":
          if (sys.onHand === true) items.push(v);
          break;
      }
    }

    // Each case the lock withholds from this viewer stands as one box: picked, or one per case under
    // (all), where a case inside a withheld case is not named because its own row is not drawn.
    model.withheldCases = actorContainers
      .filter(c => withholds(c) && (model.containerShowAll || (c._id === viewId)) && !withholds(parentOf(c)))
      .map(c => ({ name: c.name, said: c.system.lockedDescription, mass: MGT2Helper.roundWeight(c.system.weight) }));
    model.containerHeld = !model.containerShowAll && (model.withheldCases.length > 0);

    const life = actor.system.life;
    model.lifeTrack = (settings.showLife && life.max > 0) ? {
      wound: Math.min(100, Math.round((life.damage / life.max) * 100)),
      stun: Math.min(100, Math.round((actor.system.stun / life.max) * 100)),
      // The hatch sits at the far end of the fill: the stun is the most recent part of the wound.
      stunFrom: Math.min(100, Math.round(((life.damage - actor.system.stun) / life.max) * 100))
    } : null;

    // What each recovery control needs to say before it is pressed: the conditions the rules put on
    // it, and the rate it will use.
    const states = actor.system.states;
    const augment = actor.system.augmentTL;
    model.recovery = {
      damaged: actor.system.damagedLinks.length,
      enduranceDM: actor.system.enduranceDM,
      firstAidUsed: states.firstAidUsed,
      needsSurgery: states.needsSurgery,
      surgeryByRule: states.surgeryByRule,
      canMedicalCare: states.canMedicalCare,
      unconscious: states.unconscious,
      reviveDM: actor.system.enduranceDM + states.reviveFailures,
      naturalFormula: MGT2Helper.showFormula(actor.system.naturalHealingFormula),
      mental: actor.system.constructor.MENTAL_LINKS.some(k => actor.system.characteristics[k].damage > 0),
      // The reserve is outside the damage chain, so no other procedure on this block reaches it.
      psi: (Rules.on("psionics") && (actor.system.config.psionic === true))
        ? { spent: actor.system.characteristics.psionic.damage } : null,
      augment: augment ? game.i18n.format("MGT2.Recovery.AugmentAt", augment) : null
    };

    // Core folio 81: the rads are a running total, and what they have already cost permanently is
    // read off the same table the next dose will be — so the panel states the standing penalty
    // beside the count instead of leaving the number to be looked up.
    const rads = actor.system.health?.radiations ?? 0;
    const band = actor.system.constructor.radiationBand?.(rads);
    model.radiation = band ? {
      rads,
      endurance: band.endurance,
      protection: actor.system.radiationProtection
    } : null;

    // The budget block's bar is a CSS variable, and the numbers behind it are already derived — so
    // the percentage is computed here rather than walked out of the DOM the way the kit does.
    const inventory = actor.system.inventory;
    model.encumbranceNormal = inventory.encumbrance.normal;
    model.encumbranceOver = actor.system.states.encumbrance;
    model.encumbrancePercent = inventory.encumbrance.normal > 0
      ? Math.min(100, Math.round((inventory.weight / inventory.encumbrance.normal) * 100))
      : 0;
    // The cap tick sits where the fill stops, so an overrun reads as an overrun.
    model.encumbranceTick = model.encumbranceOver ? 100 : model.encumbrancePercent;
    model.protectionVs = (armors.some(view => view.conditional && (view.system.equipped === true))
      || traitConditional(actor.system.traitMap?.armour)) ? this.#protectionVs() : "";

    // CSC p.53, p.54, p.61. Advisory: the outranked augments stay fitted and stay listed.
    const issues = actor.system.augmentIssues;
    model.augmentLimits = [["skill", "MGT2.Actor.AugmentSkillLimit"],
      ["characteristic", "MGT2.Actor.AugmentCharacteristicLimit"], ["protection", "MGT2.Actor.AugmentProtectionLimit"]]
      .filter(([key]) => issues[key].length)
      .map(([key, label]) => ({ label,
        names: issues[key].map(id => actor.items.get(id)?.name).filter(Boolean).join(" · ") }));

    const byName = MGT2Helper.compareByName;
    const byLabel = (a, b) => a.rollName.toLowerCase().localeCompare(b.rollName.toLowerCase(), game.i18n.lang);
    Object.assign(model, {
      softwares: softwares.sort(byName),
      augments: augments.sort(byName),
      armors: armors.sort(byName),
      computers: computers.filter(view => !withholds(view)).sort(byName),
      careers, // First In First Out
      contacts: contacts.sort(byName),
      containers: containers.sort(byName),
      diseases: diseases.sort(byName),
      wounds,
      equipments: equipments.sort(byName),
      items: items.sort(byName),
      actorContainers: shownContainers.sort(byName),
      skills: skills.sort(byLabel),
      psionics: psionics.sort(byName),
      weapons: weapons.sort(byName),
      containerItems: containerItems.sort((a, b) =>
        a.containerName.localeCompare(b.containerName)
        || a.name.toLowerCase().localeCompare(b.name.toLowerCase()))
    });

    model.traits = prepareTraitBlock(actor.system.ownTraits, "traits",
      actor.system.traitFamily, "MGT2.Items.Traits", true);
    model.species = this.#prepareSpecies();
    const untrained = RollPromptHelper.untrained(actor);
    model.untrained = { ...untrained, display: MGT2Helper.signed(untrained.dm, "+0") };
    Object.assign(model, this.#prepareSkillViews(model.skills));
    // Empty for every human, which is what keeps the sex control off the sheet — not a setting.
    // Paired here because `selectOptions` reads a BARE string array positionally and would write
    // the index: an unpaired `["Female", "Male"]` stores `0` and no law would ever match again.
    model.sexes = Chargen.sexes(actor).map(value => ({ value, label: value }));
    model.effects = prepareEffects(actor);
    model.loss = this.#prepareLoss();
    model.training = this.#prepareProgrammes();
    model.entitlements = this.#prepareEntitlements();

    return model;
  }

  /**
   * The Benefit ledger: what a career owed, what it has been spent on, and what was given up.
   * @returns {object[]}
   */
  #prepareEntitlements() {
    const actor = this.actor;
    return (actor.system.entitlements ?? []).map((row, index) => {
      const item = row.item ? actor.items.get(row.item) : null;
      return {
        index,
        label: Muster.label(row),
        kind: game.i18n.localize(MGT2.BenefitKinds[row.kind] ?? row.kind),
        from: [actor.items.get(row.provenance?.career)?.name,
          row.provenance?.term ? game.i18n.format("MGT2.Chargen.Benefits.Term",
            { n: row.provenance.term }) : ""].filter(part => part).join(" · "),
        // Kept on the row, so a redeemed line still reads after its Item has been deleted.
        note: item?.name || row.note,
        itemId: item?.id ?? "",
        state: row.surrendered ? "surrendered" : (row.redeemed ? "redeemed" : "owed"),
        open: !row.redeemed && !row.surrendered
      };
    });
  }

  /** @returns {object|null}   Null where no Item is linked, which is the panel's empty state. */
  #prepareSpecies() {
    const item = this.actor.system.species;
    if ( !item ) return null;
    const source = item.system.source;
    const glosses = this.actor.system.speciesTraits.map(traitGloss);
    return {
      id: item.id,
      name: item.name,
      img: item.img,
      source: [source?.book, source?.page].filter(Boolean).join(" "),
      description: item.system.description,
      hasLong: Boolean(item.system.descriptionLong),
      modifiers: (item.system.modifiers ?? [])
        .filter(modifier => modifier.characteristic && Number.isFinite(modifier.value))
        // Only the rows the derivation applies: a modifier for the other sex is not this Traveller's.
        .filter(modifier => !modifier.sex
          || (MGT2Helper.skillSlug(modifier.sex) === MGT2Helper.skillSlug(this.actor.system.personal?.sex)))
        .map(modifier => ({
          label: game.i18n.localize(CONFIG.MGT2.Characteristics[modifier.characteristic]),
          value: modifier.value
        })),
      traits: this.actor.system.speciesTraits.map(formatTrait),
      glosses,
      glossed: glosses.some(Boolean)
    };
  }

  /** The Skills block's view on this window, `held`, `all` or `combat`; null until first drawn. */
  #skillView = null;

  /** Whether the actor was in the fight when the view was last settled. */
  #fighting = null;

  /** In the active combat, on a client that follows it; `actor.inCombat` reads the tracker's viewed one instead. */
  get #inFight() {
    return game.settings.get("mgt2", FOLLOW_COMBAT_SETTING)
      && Boolean(game.combats?.active?.getCombatantsByActor(this.actor).length);
  }

  /** A fight that starts or ends moves the view when something is marked; a pick by hand holds until then. */
  #settleSkillView(marked) {
    const fighting = this.#inFight;
    if ( this.#skillView === null ) this.#skillView = (fighting && marked) ? "combat" : "held";
    else if ( (fighting !== this.#fighting) && marked ) this.#skillView = fighting ? "combat" : "held";
    this.#fighting = fighting;
    return this.#skillView;
  }

  /** The combat hooks' call: redraw the Skills block once this actor's fight has started or ended. */
  followFight() {
    if ( this.rendered && ("combatSkills" in this.actor.system) && (this.#inFight !== this.#fighting) ) {
      this.render({ parts: [this.constructor.SKILLS_PART] });
    }
  }

  /** The world's skill names changed: a block listing them is redrawn. */
  skillNamesChanged() {
    if ( this.rendered && (this.#skillView === "all") ) this.render({ parts: [this.constructor.SKILLS_PART] });
  }

  /** The Skills block's rows under its view, the skills the actor lacks in it greyed, and each row's combat mark. */
  #prepareSkillViews(skills) {
    const actor = this.actor;
    if ( !("combatSkills" in actor.system) ) return { skillRows: skills };
    const marks = actor.system.combatSkills;
    const { byRow, unheld } = TravellerActorSheet.#combatRows(skills, marks);
    const view = this.#settleSkillView(marks.length > 0);
    const marking = this.isEditMode && this.canEditContent;
    const tip = (key, skill) => game.i18n.format(key, { skill });
    const mark = (on, name) => (marking
      ? { on, tip: tip(on ? "MGT2.Actor.CombatSkillUnmark" : "MGT2.Actor.CombatSkillMark", name) } : null);
    // A lit row's toggle names the marks it removes: a bare `Pilot`, or the `Pilot (spacecraft)` folio 58 draws here.
    for ( const row of skills ) {
      const drawn = byRow.get(row._id);
      row.mark = mark(Boolean(drawn), drawn ? drawn.map(one => MGT2Helper.skillLabel(one)).join(", ") : row.rollName);
    }
    // Held by the list's own key too: a name the vocabulary lacks, `Électro` beside a held `Electro`, is one skill.
    const heldKeys = new Set(skills.map(row => MGT2Helper.skillKey(MGT2Helper.skillParent(row.name) ?? row.name)));
    const lacking = { all: () => SkillNames.names.filter(name => !heldKeys.has(MGT2Helper.skillKey(name))
        && (MGT2Helper.skillLevel(actor.items, name) === null)),
      combat: () => unheld }[view]?.() ?? [];
    return {
      skillRows: (view === "combat") ? skills.filter(row => byRow.has(row._id)) : skills,
      unheldSkills: lacking.map(name => ({ name, label: MGT2Helper.skillLabel(name),
        roll: !MGT2.Untrained.skills.some(reducer => MGT2Helper.matchesSkill(name, reducer)),
        rollTip: tip("MGT2.Actor.UnheldRoll", MGT2Helper.skillLabel(name)),
        addTip: tip("MGT2.Actor.UnheldAdd", MGT2Helper.skillLabel(name)),
        mark: mark(marks.some(one => sameSkill(one, name)), MGT2Helper.skillLabel(name)) })),
      skillViews: ["held", "all", "combat"].map(key => ({ key, label: `MGT2.Actor.SkillView.${key}`, on: key === view }))
    };
  }

  /** The held rows each mark draws in the combat view, and the marks held in no form; Core folio 58 for a speciality. */
  static #combatRows(rows, marks) {
    const byRow = new Map();
    const unheld = [];
    for ( const mark of marks ) {
      const parent = MGT2Helper.skillParent(mark);
      let hit = rows.filter(row => MGT2Helper.matchesSkillItem(row, mark));
      if ( !hit.length && parent ) hit = rows.filter(row => MGT2Helper.matchesSkillItem(row, parent));
      for ( const row of hit ) byRow.set(row._id, [...(byRow.get(row._id) ?? []), mark]);
      if ( !hit.length && !unheld.some(name => sameSkill(name, mark)) ) unheld.push(mark);
    }
    const byLabel = (a, b) => MGT2Helper.skillLabel(a).localeCompare(MGT2Helper.skillLabel(b), game.i18n.lang);
    return { byRow, unheld: unheld.sort(byLabel) };
  }

  /** @inheritDoc */
  _onClose(options) {
    super._onClose(options);
    this.#skillView = null;
    this.#fighting = null;
  }

  /** @this {TravellerActorSheet} */
  static #onSkillView(event, target) {
    this.#skillView = target.dataset.view;
    this.#fighting = this.#inFight;
    return this.render({ parts: [this.constructor.SKILLS_PART] });
  }

  /** A row's mark, held or greyed: marking stores its name typed whole; unmarking drops every mark that draws it. */
  static async #onCombatMark(event, target) {
    if ( !this.isEditable ) return;
    const marks = this.actor.system.combatSkills;
    const name = target.closest("[data-skill-name]")?.dataset.skillName ?? "";
    const id = target.closest("[data-item-id]")?.dataset.itemId;
    const rows = this.actor.items.filter(item => (item.type === "talent") && (item.system.subType === "skill"))
      .map(item => this.#itemView(item));
    const drawn = id ? (TravellerActorSheet.#combatRows(rows, marks).byRow.get(id) ?? [])
      : marks.filter(one => sameSkill(one, name));
    if ( !name && !drawn.length ) return;
    const next = drawn.length ? marks.filter(one => !drawn.includes(one)) : [...marks, name];
    return this.actor.update({ "system.combatSkills": next });
  }

  /** A greyed row's `+`: the world's or a compendium's Item of that name copied at level 0, else a bare skill. */
  static async #onSkillAdd(event, target) {
    if ( !this.isEditable ) return;
    const name = target.closest("[data-skill-name]")?.dataset.skillName;
    if ( !name ) return;
    const source = await SkillNames.source(name);
    const data = source ? MGT2Helper.stripIds(source) : { name, type: "talent", system: { subType: "skill" } };
    if ( source?.pack ) foundry.utils.setProperty(data, "_stats.compendiumSource", source.uuid);
    foundry.utils.setProperty(data, "system.level", 0);
    return this.actor.createEmbeddedDocuments("Item", [data]);
  }

  /** Folds the reader opened by hand; one with no entry keeps what the template asked for.
   * @type {Map<string, boolean>} */
  #folds = new Map();

  /** @inheritDoc */
  async _onRender(context, options) {
    await super._onRender(context, options);
    bindTraitInput(this.element, (property, text) => this.#addTrait(text));
    for ( const fold of this.element.querySelectorAll("details.fold[data-fold]") ) {
      const key = fold.dataset.fold;
      if ( this.#folds.has(key) ) fold.open = this.#folds.get(key);
      fold.addEventListener("toggle", () => this.#folds.set(key, fold.open));
    }
  }

  /** @inheritDoc */
  _onChangeForm(formConfig, event) {
    if ( !event.target.matches?.("input[data-item-level]") ) return super._onChangeForm(formConfig, event);
    return this.#setSkillLevel(event.target);
  }

  /** @inheritDoc */
  async _onFirstRender(context, options) {
    await super._onFirstRender(context, options);
    this.element.addEventListener("keydown", event => this.#tabLevel(event));
  }

  /** Tab walks the level inputs row to row, past the roll buttons between them. */
  #tabLevel(event) {
    if ( (event.key !== "Tab") || !event.target.matches?.("input[data-item-level]") ) return;
    const fields = Array.from(this.element.querySelectorAll("input[data-item-level]")).filter(f => f.offsetParent);
    const next = fields[fields.indexOf(event.target) + (event.shiftKey ? -1 : 1)];
    if ( !next ) return;
    event.preventDefault();
    next.focus();
    next.select();
  }

  /** A level typed in a skill row is written to the Item, never to the Actor's form. */
  async #setSkillLevel(field) {
    const item = this.actor.items.get(TravellerActorSheet.#itemId(field));
    if ( !item || !this.isEditable ) return;
    const stored = item._source.system.level;
    const typed = Number(field.value);
    const level = ((field.value.trim() === "") || !Number.isFinite(typed)) ? stored : Math.max(0, Math.trunc(typed));
    field.value = String(level);
    if ( level !== stored ) await item.update({ "system.level": level });
  }

  /** @inheritDoc */
  _preSyncPartState(partId, newElement, priorElement, state) {
    super._preSyncPartState(partId, newElement, priorElement, state);
    const typing = priorElement.querySelector("input[data-item-level]:focus");
    if ( typing ) state.levelTyped = (typing.value === typing.defaultValue) ? null : typing.value;
  }

  /** @inheritDoc */
  _syncPartState(partId, newElement, priorElement, state) {
    super._syncPartState(partId, newElement, priorElement, state);
    if ( !("levelTyped" in state) || !state.focus ) return;
    // A level tabbed into while the previous one was saving: keep what was typed, or select it to be typed over.
    const field = newElement.querySelector(`input[data-item-level]${state.focus}`);
    if ( !field ) return;
    if ( state.levelTyped === null ) field.select();
    else field.value = state.levelTyped;
  }

  /**
   * Resolve the embedded item id carried by the closest row of a clicked control.
   * @returns {string|undefined}
   */
  static #itemId(target) {
    return target.closest("[data-item-id]")?.dataset.itemId;
  }

  /** @this {TravellerActorSheet} */
  static async #onOpenEditor() {
    const item = this.actor.system.species;
    if ( !item ) return;
    await CharacterPrompts.openEditorFullView(item.name, item.system.descriptionLong);
  }

  static #onSpeciesFind() {
    return CompendiumExplorer.open({ cls: "Item", type: "species" });
  }

  /**
   * The sheet's door is the GIVING one, whoever presses it: a Traveller may hand their own money
   * over, and taking anybody else's is the referee's screen on the token controls.
   * @this {TravellerActorSheet}
   */
  static #onCreditTransfer() {
    return CreditSplit.open({ source: this.actor.uuid, actors: [] });
  }

  /** @this {TravellerActorSheet} */
  static async #onBenefitAdd() {
    const row = await Muster.promptRow(this.actor, { provenance: { table: "muster" } });
    if ( !row ) return;
    // Never spends a Benefit roll: this door is for a Traveller who finished on paper.
    return Muster.take(this.actor, row, { spend: false });
  }

  /** @this {TravellerActorSheet} */
  static #onBenefitRedeem(event, target) {
    return BenefitPicker.open(this.actor, Number(target.closest("[data-index]").dataset.index));
  }

  /** @this {TravellerActorSheet} */
  static async #onBenefitDelete(event, target) {
    const index = Number(target.closest("[data-index]").dataset.index);
    const rows = (this.actor.system.entitlements ?? []).map(row => ({ ...row }));
    return this.actor.update({ "system.entitlements": rows.filter((_row, at) => at !== index) });
  }

  /** @this {TravellerActorSheet} */
  static async #onTraitDelete(event, target) {
    await this.submit();
    const index = Number(target.closest(".code").dataset.traitIndex);
    // `ownTraits` and never `traits`: the merged list carries the species' at the tail.
    const traits = Object.values(this.actor.system.ownTraits ?? []);
    return this.actor.update({ "system.traits": traits.filter((_v, i) => i !== index) });
  }

  /** The typed or picked trait, parsed against the family the actor's own list speaks. */
  async #addTrait(text) {
    await this.submit();
    const replaced = [];
    const traits = appendTraitText(this.actor.system.ownTraits, text, this.actor.system.traitFamily, replaced);
    if ( !traits ) return;
    await this.actor.update({ "system.traits": traits });
    notifyReplaced(replaced, traits);
  }

  /** @this {TravellerActorSheet} */
  static async #onOpenConfig() {
    const userConfig = await CharacterPrompts.openConfig(this.actor.system);
    if ( !userConfig ) return;
    const config = foundry.utils.expandObject(userConfig);
    // The editor mirrors its ordered list into one hidden field, absent while Hits are in force.
    if ( "damageOrder" in config ) config.damageOrder = config.damageOrder ? config.damageOrder.split(",") : [];
    return this.actor.update({ "system.config": config });
  }

  /** @this {TravellerActorSheet} */
  static async #onHitsFromCharacteristics() {
    return this.actor.system.setHitsFromCharacteristics();
  }

  /** @this {TravellerActorSheet} */
  static async #onOpenCharacteristic(event, target) {
    const name = target.dataset.cfgCharacteristic;
    const system = this.actor.system;
    const characteristic = system.characteristics[name];
    const chain = system.config.damageOrder;
    const rank = chain.indexOf(name) + 1;
    const flagged = system.characteristicKeys.filter(key => !((key === "hits") && system.hitsRuleApplies));

    const userConfig = await CharacterPrompts.openCharacteristic({
      key: name,
      label: game.i18n.localize(system.characteristicNames?.[name]?.label || TravellerActorSheet.#linkLabel(name)),
      characteristic,
      rank,
      // A link outside the chain can only be appended, so it is offered one rank more than there
      // are links; one already in it can move anywhere.
      ranks: Array.fromRange(rank ? chain.length : chain.length + 1, 1),
      rankable: !system.hitsRuleApplies || ((name !== "hits") && !system.hitsInForce),
      showAll: flagged.some(key => !system.characteristics[key].show)
    });

    if ( !userConfig ) return;

    const data = { system: { characteristics: {} } };
    data.system.characteristics[name] = {
      // An emptied number input submits null, which the non-nullable field would reject.
      base: userConfig.base ?? characteristic.base,
      // The two stored numbers, and the only place damage can be set outright: everywhere else it
      // is applied as an amount.
      damage: userConfig.damage ?? characteristic.damage,
      show: userConfig.show
    };

    // A characteristic with no score has no pool to drain, so the dialog disables its rank control
    // and submits nothing: the chain is then left exactly as it was, legacy links included.
    if (userConfig.rank !== undefined) {
      const order = chain.filter(key => key !== name);
      if (userConfig.rank > 0) order.splice(userConfig.rank - 1, 0, name);
      if (order.join(",") !== chain.join(",")) data.system.config = { damageOrder: order };
    }

    if (userConfig.showAll === true) {
      for (const key of flagged) {
        const value = this.actor.system.characteristics[key];
        if (key !== name && !value.show) {
          data.system.characteristics[key] = { show: true };
        }
      }
    }

    return this.actor.update(data);
  }

  /** A chain link's label: a characteristic on a person, a pool on everything else. */
  static #linkLabel(key) {
    return MGT2.Characteristics[key] ?? MGT2.DamageTracks[key] ?? key;
  }

  /** Spend or recover on one characteristic's own track, by the amount sitting in the control. */
  static async #onApplyDamage(event, target) {
    const control = target.closest(".dmgctl");
    const key = control?.dataset.characteristic;
    const amount = (Number(control?.querySelector("input")?.value) || 0) * Number(target.dataset.sign ?? 1);
    if ( !key || !amount ) return;

    const c = this.actor.system.characteristics[key];
    const damage = Math.min(c.max, Math.max(0, c.damage + amount));
    if ( damage === c.damage ) return;
    return this.actor.update({ [`system.characteristics.${key}.damage`]: damage });
  }

  /**
   * The reverse direction, worded by type in one place: a person is healed, a craft is repaired.
   * @type {Record<string, string>}
   */
  static #HEAL_LABEL = {
    robot: "MGT2.Actor.robot.Repair",
    vehicle: "MGT2.Actor.vehicle.Repair",
    spacecraft: "MGT2.Actor.spacecraft.Repair"
  };

  /** The pool, the wound track and the tail icon are one door. */
  static async #onOpenDamage() {
    const result = await CharacterPrompts.openDamage({
      system: this.actor.system,
      name: this.actor.name,
      healLabel: TravellerActorSheet.#HEAL_LABEL[this.actor.type] ?? "MGT2.Actor.Heal"
    });
    if ( !result ) return;

    const amount = Math.max(0, Number(result.amount) || 0);
    if ( !amount ) return;
    // Re-read off the document: the dialog was awaited, and an update in the meantime would have
    // replaced `actor.system` with a fresh instance.
    const system = this.actor.system;
    return (result.direction === "heal")
      ? system.applyDamage(-amount, { raw: true })
      : system.applyDamage(amount, { raw: true, overflow: result.overflow });
  }

  /**
   * The stun sub-track is stored and bounded and Rest 1 h puts it back, so its own number is the
   * control that changes it.
   */
  static #onEditStun(event, target) {
    if ( target.hidden ) return;
    const field = document.createElement("input");
    field.type = "number";
    field.className = "edit";
    field.min = "0";
    field.value = String(this.actor.system.stun);
    field.setAttribute("aria-label", game.i18n.localize("MGT2.Actor.Stun"));
    target.hidden = true;
    target.after(field);
    field.focus();
    field.select();

    let closed = false;
    const close = commit => {
      if ( closed ) return;
      closed = true;
      const value = Math.max(0, Number(field.value) || 0);
      field.remove();
      target.hidden = false;
      if ( commit ) return this.#setStun(value);
    };
    // `submitOnChange` listens for `change` on the form.
    field.addEventListener("change", changeEvent => changeEvent.stopPropagation());
    field.addEventListener("keydown", keyEvent => {
      if ( keyEvent.key === "Enter" ) { keyEvent.preventDefault(); close(true); }
      else if ( keyEvent.key === "Escape" ) { keyEvent.preventDefault(); close(false); }
    });
    field.addEventListener("blur", () => close(true));
  }

  /** Set the sub-track outright. */
  async #setStun(value) {
    const system = this.actor.system;
    const delta = value - system.stun;
    if ( !delta ) return;

    if ( delta > 0 ) {
      const result = await system.applyDamage(delta, { raw: true, stun: true });
      if ( result?.rounds > 0 ) {
        ui.notifications.info(MGT2Helper.plural("MGT2.Actor.StunIncapacitated",
          result.rounds, { name: this.actor.name, rounds: result.rounds }));
      }
      return;
    }

    const c = system.characteristics[system.stunLink];
    const healed = Math.min(-delta, c?.damage ?? 0);
    return this.actor.update({
      system: {
        stun: system.stun + delta,
        characteristics: healed > 0 ? { [system.stunLink]: { damage: c.damage - healed } } : {}
      }
    });
  }

  /** Core p.79: an hour of rest wipes the stun sub-track, and that much of the wound with it. */
  static async #onRestHour() {
    return this.actor.system.restHour();
  }

  /** No card here and so no Effect: the pool opens at Core p.82's minimum of one and is editable. */
  static async #onFirstAid() {
    return ChatHelper.applyFirstAid(this.actor, 1);
  }

  /** "Once only" is spent per injury, and only a referee knows a new one has been taken. */
  static async #onFirstAidReset() {
    return this.actor.update({ "system.states.firstAidUsed": false });
  }

  /** @this {TravellerActorSheet} */
  static async #onSurgery() {
    const system = this.actor.system;
    const result = await CharacterPrompts.openSurgery({ augment: system.augmentTL });
    if ( !result ) return;

    const outcome = CharacterPrompts.surgeryPoints(Number(result.effect) || 0, result.points);
    if ( outcome.success ) {
      return ChatHelper.applyRestore(this.actor,
        { procedure: "MGT2.Recovery.Surgery", points: outcome.points });
    }

    // Core p.82: a failed operation costs the patient points, and that is damage — so it goes
    // through the chain, where the unconscious threshold and death are waiting for it.
    await this.actor.system.applyDamage(outcome.points, { raw: true });
    return ChatHelper.postRecovery(this.actor, "MGT2.Recovery.Surgery",
      game.i18n.format("MGT2.Recovery.Costs", { points: outcome.points }));
  }

  /** Core p.83 divides this one evenly, so it places itself and never opens the prompt. */
  static async #onMedicalCare() {
    const system = this.actor.system;
    const result = await CharacterPrompts.openMedicalCare(
      { enduranceDM: system.enduranceDM, augment: system.augmentTL });
    if ( !result ) return;

    // Re-read after the dialog: an update replaces `actor.system` with a fresh instance.
    const live = this.actor.system;
    const distribution = live.spreadEvenly(live.medicalCarePoints(result.medic));
    const healed = await live.applyHeal(distribution);
    return ChatHelper.postRecovery(this.actor, "MGT2.Recovery.MedicalCare",
      ChatHelper.restoredMessage(healed, distribution));
  }

  /** Core p.83's rate can come out negative while surgery is required, and then it is a wound. */
  static async #onNaturalHealing() {
    const system = this.actor.system;
    // Companion p.80: a starving Traveller "does not heal from injuries".
    if (Rules.on("starvation") && system.states.starving) {
      return void ui.notifications.warn(game.i18n.localize("MGT2.Recovery.StarvingNoHealing"));
    }
    const roll = await new Roll(system.naturalHealingFormula).roll();
    // Core p.83 makes the rate a wound only while surgery is required; otherwise it heals nothing.
    const points = system.states.needsSurgery ? roll.total : Math.max(0, roll.total);

    let message;
    const live = this.actor.system;
    if ( points < 0 ) {
      await live.applyDamage(-points, { raw: true });
      message = game.i18n.format("MGT2.Recovery.Costs", { points: -points });
    } else {
      // The rule divides nothing here, so this takes the chain's own backwards heal.
      const healed = Math.min(points, live.life.damage);
      await live.applyDamage(-points, { raw: true });
      message = ChatHelper.restoredMessage(healed, {});
    }
    return ChatHelper.postRecovery(this.actor, "MGT2.Recovery.NaturalHealing", message, roll);
  }

  /** @this {TravellerActorSheet} */
  static async #onMentalHealing() {
    const keys = await this.actor.system.healMental();
    const detail = keys.map(key => game.i18n.localize(MGT2.Characteristics[key])).join(" · ");
    return ChatHelper.postRecovery(this.actor, "MGT2.Recovery.Mental",
      game.i18n.format("MGT2.Recovery.Restored", { points: keys.length, detail }));
  }

  /** Core p.228: one point an hour from the fourth hour, and the only procedure reaching PSI. */
  static async #onPsiRest() {
    const spent = this.actor.system.characteristics.psionic.damage;
    const result = await CharacterPrompts.openPsiRest({ spent });
    if ( !result ) return;

    const rest = await this.actor.system.restPsi(result.hours);
    if ( !rest ) return;
    return ChatHelper.postRecovery(this.actor, "MGT2.Recovery.PsiRest",
      game.i18n.format("MGT2.Recovery.RestoredPlain", { points: rest.recovered }));
  }

  /** Core p.83: an END check per minute, each failure adding a cumulative DM+1 to the next. */
  static async #onRevive() {
    const system = this.actor.system;
    const failures = system.states.reviveFailures;
    const roll = await new Roll(`2d6${MGT2Helper.getFormulaDM(system.enduranceDM + failures)}`).roll();
    const awake = roll.total >= MGT2Helper.getEffectTarget(null).value;

    await this.actor.update({ system: { states: awake
      ? { reviveFailures: 0, consciousWound: this.actor.system.life.damage }
      : { reviveFailures: failures + 1 } } });

    return ChatHelper.postRecovery(this.actor, "MGT2.Recovery.Revive",
      game.i18n.localize(awake ? "MGT2.Recovery.Awake" : "MGT2.Recovery.StillOut"), roll);
  }

  /** Take a dose. */
  static async #onRadiation() {
    const system = this.actor.system;
    const result = await CharacterPrompts.openRadiation(
      { protection: system.radiationProtection, rads: system.health.radiations });
    if (!result) return;

    const source = MGT2.RadiationSources[result.source];
    const roll = source ? await new Roll(source.formula).roll() : null;
    return ChatHelper.resolveExposure(this.actor,
      { dose: roll ? roll.total : MGT2Helper.getIntegerFromInput(result.rads), roll });
  }

  /** One row of the permanent-change log. */
  static async #onLossAdd() {
    const system = this.actor.system;
    const result = await CharacterPrompts.openCharacteristicLoss({
      cash: system.finance.credits,
      rows: system.rollableCharacteristics.map(key => ({
        key,
        label: game.i18n.localize(MGT2.Characteristics[key]),
        // What the Traveller has NOW, which is what the reader is watching move — `max` is `base +
        // auto + effect` floored at 0, so it already carries every earlier row.
        now: system.characteristics[key].max,
        base: system.characteristics[key].base
      }))
    });
    if (!result) return;

    const care = MGT2.CharacteristicCare;
    const changes = {};
    for (const [name, value] of Object.entries(result)) {
      if (!name.startsWith("delta.")) continue;
      const delta = MGT2Helper.getIntegerFromInput(value);
      if (delta) changes[name.slice(6)] = delta;
    }

    // Folio 49: the crisis is ONE rolled price whatever it restores, so it is rolled here rather
    // than typed — `openRadiation`'s device, and for the same reason.
    let cost = MGT2Helper.getIntegerFromInput(result.cost);
    if (result.source === "ageingCrisisCare") {
      cost = (await new Roll(MGT2Helper.damageFormula(care.crisisFormula)).roll()).total;
    }
    if (!Object.keys(changes).length && !cost) return;

    const live = this.actor.system;
    const log = live.characteristicLog.map(entry => ({ ...entry }));
    log.push({
      source: result.source,
      term: MGT2Helper.hasValue(result, "term") ? MGT2Helper.getIntegerFromInput(result.term) : null,
      age: MGT2Helper.hasValue(result, "age") ? MGT2Helper.getIntegerFromInput(result.age) : null,
      roll: MGT2Helper.hasValue(result, "roll") ? MGT2Helper.getIntegerFromInput(result.roll) : null,
      changes, cost, note: String(result.note ?? "").trim(), byHand: true
    });

    const update = { "system.characteristicLog": log };
    // Folio 52: what the Traveller cannot pay becomes debt carried into play.
    if (result.billed && (cost > 0)) {
      const paid = Math.min(live.finance.credits, cost);
      update["system.finance.credits"] = live.finance.credits - paid;
      update["system.finance.debt"] = live.finance.debt + (cost - paid);
      update["system.finance.notes"] = [live.finance.notes, game.i18n.localize(MGT2.CharacteristicLossSources[result.source])]
        .filter(part => part).join(" · ");
    }
    return this.actor.update(update);
  }

  /**
   * A row deleted by index, which is safe here and is not on the ship's arrays: a log entry carries
   * no reference to its neighbours, so removing one cannot falsify another — the sum simply loses
   * that row, and the score it derives moves with it.
   */
  static async #onLossDelete(event, target) {
    const index = Number(target.closest("[data-loss-index]")?.dataset.lossIndex ?? -1);
    const log = this.actor.system.characteristicLog
      .map(entry => ({ ...entry })).filter((entry, i) => i !== index);
    if (log.length === this.actor.system.characteristicLog.length) return;
    return this.actor.update({ "system.characteristicLog": log });
  }

  /**
   * The log as the sheet reads it: each row with its changes already named and signed, the running
   * score beside the characteristics that moved, and what the whole log has cost.
   */
  #prepareLoss() {
    const system = this.actor.system;
    const log = system.characteristicLog;
    if (!Array.isArray(log)) return null;
    const running = {};
    const rows = log.map((entry, index) => ({
      index,
      source: game.i18n.localize(MGT2.CharacteristicLossSources[entry.source] ?? entry.source),
      when: [
        entry.term === null ? null : game.i18n.format("MGT2.Loss.TermN", { n: entry.term }),
        entry.age === null ? null : game.i18n.format("MGT2.Loss.AgeN", { n: entry.age })
      ].filter(part => part).join(" · "),
      roll: entry.roll,
      cost: entry.cost,
      note: ((entry.source === "event") && !entry.byHand) ? MGT2Helper.tableWord(entry.note) : entry.note,
      changes: Object.entries(entry.changes ?? {})
        .filter(([key]) => key in system.characteristics)
        .map(([key, delta]) => ({
          key, delta: MGT2Helper.signed(delta),
          label: game.i18n.localize(MGT2.Characteristics[key]), negative: delta < 0
        }))
    }));

    // The score each moved characteristic now stands at, against the one it was rolled with.
    for (const entry of log) {
      for (const key of Object.keys(entry.changes ?? {})) {
        if (key in system.characteristics) running[key] = true;
      }
    }
    return {
      rows,
      // Two different facts, and the log distinguishes them where a single flag cannot.
      crisis: system.states.ageingCrisis,
      zeroed: Object.keys(running).some(key => !MGT2.CharacteristicCare.crisisExempt.includes(key)
        && (system.characteristics[key].max <= 0) && (system.characteristics[key].base > 0)),
      paid: log.reduce((sum, entry) => sum + (entry.cost ?? 0), 0),
      moved: Object.keys(running).map(key => ({
        label: game.i18n.localize(MGT2.Characteristics[key]),
        base: system.characteristics[key].base,
        now: system.characteristics[key].max,
        lost: system.characteristics[key].max < system.characteristics[key].base
      }))
    };
  }

  /**
   * The training strip: one row per live programme, and the edit-only hatch onto the stored fields
   * of the row at the top.
   */
  #prepareProgrammes() {
    const training = this.actor.system.training;
    if ( !training ) return null;

    const rows = [];
    for ( const [id, programme] of Object.entries(training.programmes) ) {
      if ( programme.closed ) continue;
      const skill = programme.target.kind === "skill";
      // Core p.55: a failed period is eight weeks that bought nothing, and the ones before the last
      // grant belong to a level already reached.
      const since = programme.log.slice(
        programme.log.findLastIndex(row => row.kind === "grant") + 1);
      const failed = since.filter(row => (row.kind === "period") && (row.ok === false)).length;

      rows.push({
        id,
        companion: programme.engine === "companion",
        badge: `MGT2.Training.Badge.${programme.engine}`,
        name: skill ? programme.target.key
          : game.i18n.localize(MGT2.Characteristics[programme.target.key] ?? programme.target.key),
        isNew: programme.held === null,
        held: programme.held,
        next: programme.next,
        range: game.i18n.format(skill ? "MGT2.Training.LevelRange" : "MGT2.Training.ValueRange", {
          from: (programme.held === null)
            ? game.i18n.localize("MGT2.Training.NewSkill") : programme.held,
          to: programme.next
        }),
        xp: programme.xp,
        cost: programme.cost,
        percent: programme.percent,
        boxes: Array.fromRange(training.weeksPerPeriod).map(week => week < programme.weeks),
        pips: [...Array.fromRange(programme.periodsPassed).map(() => "pass"),
          ...Array.fromRange(programme.periodsLeft).map(() => ""),
          ...Array.fromRange(failed).map(() => "fail")],
        barred: programme.barred ? TravellerActorSheet.#barredReason(programme.target) : null,
        // What is actually waiting on the player: it sorts to the top and takes the accent rail.
        waiting: !programme.barred && (programme.ready || programme.checkDue),
        verb: TravellerActorSheet.#trainingVerb(programme),
        targetLabel: MGT2.TrainingTargets[programme.target.kind],
        key: programme.target.key,
        weeks: programme.weeks,
        characteristic: programme.characteristic
      });
    }
    rows.sort((a, b) => Number(b.waiting) - Number(a.waiting));

    const first = rows[0];
    return {
      rows,
      // The stored fields stay repairable, but they are not the interface: edit mode only, beneath
      // the strip and never inside it, and for one programme — more than that is what the window is
      // for.
      hatch: first ? {
        fields: this.actor.system.schema.fields.training.fields.programmes.element.fields,
        label: first.targetLabel,
        key: first.key,
        weeks: first.weeks,
        characteristic: first.characteristic,
        names: {
          key: `system.training.programmes.${first.id}.target.key`,
          weeks: `system.training.programmes.${first.id}.weeks`,
          characteristic: `system.training.programmes.${first.id}.characteristic`
        }
      } : null
    };
  }

  /**
   * Why neither book lets this programme reach anything: Core p.55 bars Jack-of-all-Trades
   * outright, and Companion p.42's table names five characteristics — SOC by name, PSI because
   * psionic strength has training rules of its own.
   */
  static #barredReason(target) {
    if ( target.kind !== "characteristic" ) return "MGT2.Training.Barred.jackOfAllTrades";
    return (target.key === "psionic")
      ? "MGT2.Training.Barred.psionic" : "MGT2.Training.Barred.social";
  }

  /**
   * The one verb a row offers, and never two.
   * @returns {{action: string, label: string, hot: boolean}|null}
   */
  static #trainingVerb(programme) {
    if ( programme.barred ) return null;
    const companion = programme.engine === "companion";
    if ( programme.ready ) {
      return { action: "trainingOpen", hot: true,
        label: game.i18n.format(companion ? "MGT2.Training.Buy" : "MGT2.Training.Grant",
          { n: programme.next }) };
    }
    if ( programme.checkDue ) {
      return { action: "trainingCheck", hot: true,
        label: game.i18n.format("MGT2.Training.Check", {
          characteristic: game.i18n.localize(
            `MGT2.Characteristics.${programme.checkCharacteristic}.short`)
        }) };
    }
    return companion
      ? null : { action: "trainingWeek", hot: false,
        label: game.i18n.localize("MGT2.Training.LogWeek") };
  }

  /** The programme key carried by the clicked strip row. */
  static #programmeId(target) {
    return target.closest("[data-programme-id]")?.dataset.programmeId;
  }

  /** Core p.55: one more week of the open Study Period. */
  static async #onTrainingWeek(event, target) {
    const id = TravellerActorSheet.#programmeId(target);
    const training = this.actor.system.training;
    const programme = training?.programmes[id];
    if ( !programme ) return;

    const weeks = Math.min(training.weeksPerPeriod, programme.weeks + 1);
    if ( weeks === programme.weeks ) return;
    return this.actor.update({ [`system.training.programmes.${id}.weeks`]: weeks });
  }

  /** The check that settles what is open, and the only thing either engine rolls from the strip. */
  static async #onTrainingCheck(event, target) {
    const id = TravellerActorSheet.#programmeId(target);
    const programme = this.actor.system.training?.programmes[id];
    if ( !programme?.checkDue || programme.barred || programme.closed ) return;

    const companion = programme.engine === "companion";
    // Companion p.41: the teacher's own level caps what can be learned, and the check is taken at
    // DM−the level being reached.
    const modifiers = companion
      ? [{ key: "training", label: "MGT2.Training.TeachingDM", dm: -programme.next }] : [];
    const message = await TravellerActorSheet.roll(this.actor, {
      roll: "characteristic",
      characteristic: programme.checkCharacteristic,
      difficulty: "Average",
      modifiers
    }, this.token);
    if ( !(message instanceof ChatMessage) ) return message;

    const effect = checkOf(message)?.effect;
    if ( !Number.isInteger(effect) ) return message;
    const total = message.rolls?.[0]?.total;
    const ok = effect >= 0;

    // Re-read off the document: the prompt was open across other people's writes, so the model
    // captured before it is a different instance answering with the old numbers.
    const current = this.actor.system.training.programmes[id];
    if ( !current ) return message;
    const log = current.log.map(row => ({ ...row }));
    const update = { [`system.training.programmes.${id}.log`]: log };

    if ( companion ) {
      log.push({ kind: "teaching", ok, amount: ok ? 1 : 0,
        roll: Number.isInteger(total) ? total : null });
    } else {
      // The open period's note is promoted into the row that closes it, and the counter goes back
      // to zero: a period is spent whether it passed or failed.
      log.push({ kind: "period", ok, amount: current.weeks,
        roll: Number.isInteger(total) ? total : null, note: current.note });
      update[`system.training.programmes.${id}.weeks`] = 0;
      update[`system.training.programmes.${id}.note`] = "";
    }
    return this.actor.update(update);
  }

  static #onChargenOpen() {
    return ChargenScreen.open({ add: this.actor });
  }

  /** Core p.9's first step, from the Traveller's own sheet rather than from the group's grid. */
  static #onRollCharacteristics() {
    return CreationCharacteristics.run(this.actor);
  }

  /** The training window, on the programme the clicked row names. */
  static #onTrainingOpen(event, target) {
    const open = game.mgt2?.trainingScreen;
    if ( typeof open !== "function" ) {
      return void console.warn(
        "MGT2 | game.mgt2.trainingScreen is not registered, so the training strip has no window to open.");
    }
    return open(this.actor, { programme: TravellerActorSheet.#programmeId(target) });
  }

  /**
   * The distance to the one targeted token, measured with Foundry's own `measurePath` so the figure
   * agrees with what the ruler draws — centre to centre, elevation included, and on the diagonal
   * rule the manifest declares (`grid.diagonals`, Euclidean, Companion p.173).
   * @param {TokenDocument|null} token   The sheet's own token, where the sheet has one
   * @returns {{distance: number, target: string}|null}
   */
  static #measureRange(actor, token, weapon) {
    const targets = Array.from(game.user?.targets ?? []);
    if (!canvas?.ready || (targets.length !== 1)) return null;

    // `scene.grid.units` is free text, so it is matched against the two units the system knows.
    const units = String(canvas.scene?.grid.units ?? "").trim().toLowerCase();
    const scale = Object.keys(MGT2.MetricRange).find(key =>
      game.i18n.localize(MGT2.MetricRange[key]).toLowerCase() === units);
    if (!scale || (scale !== weapon?.system.effective?.range.unit)) return null;

    const distance = TravellerActorSheet.#distanceTo(actor, token, targets[0]);
    return (distance === null) ? null : { distance, target: targets[0].document.name };
  }

  /** Centre to centre from the attacker, rounded to 0.1, or null where the attacker has no token. */
  static #distanceTo(actor, token, target) {
    // The sheet's own token first: an unlinked NPC opened from its token is *that* token, not a
    // sibling.
    const placed = token ? null : actor.getActiveTokens();
    const from = token ?? ((placed?.length === 1) ? placed[0] : null);
    const start = (from?.document ?? from)?.getCenterPoint();
    if (!start) return null;
    const measured = canvas.grid.measurePath([start, target.document.getCenterPoint()]).distance;
    return Math.round(measured * 10) / 10;
  }

  /** Who this user had targeted as the attack was rolled, which the damage card applies to. */
  static #targetsOf(actor, token) {
    if (!canvas?.ready) return [];
    return Array.from(game.user?.targets ?? [], target => ({
      uuid: target.document.uuid,
      name: target.document.name,
      img: MGT2Helper.tokenPortrait(target.document),
      distance: TravellerActorSheet.#distanceTo(actor, token, target)
    }));
  }

  /** Core p.74's Common Modifiers, read off the prompt. @returns {[string, number][]} */
  static #attackModifiers(data, weapon) {
    const terms = [];
    const named = key => game.i18n.localize(MGT2.AttackModifiers[key].label);
    const aim = MGT2.AttackModifiers.aiming;

    const aiming = TravellerActorSheet.#aiming(data);
    const threshold = TravellerActorSheet.#rangeThreshold(data, aiming);
    if (aiming > 0) terms.push([named("aiming"), aiming * aim.dm]);
    const laser = MGT2.AttackModifiers.laserSight;
    if ((data.laserSight === true) && !(MGT2Helper.getNumberFromInput(data.distance)
      >= MGT2Helper.metresIn(laser.under, weapon?.system.effective?.range.unit))) terms.push([named("laserSight"), laser.dm]);

    const fast = MGT2.AttackModifiers.fastMovingTarget;
    const steps = Math.floor(Math.max(0, MGT2Helper.getNumberFromInput(data.targetMovement)) / fast.per);
    if (steps > 0) terms.push([named("fastMovingTarget"), steps * fast.dm]);

    const band = MGT2Helper.rangeBand(data.distance, weapon?.system.effective?.range.value, threshold);
    // Out of range is reported and rolled anyway, so it reaches the card with no DM at all.
    if (band && ((band.key === "out") || band.dm)) {
      terms.push([game.i18n.localize(MGT2.RangeBands[band.key].label), band.dm]);
    }

    if (data.cover === true) terms.push([named("cover"), MGT2.AttackModifiers.cover.dm]);
    if (data.prone === true) terms.push([named("prone"), MGT2.AttackModifiers.prone.dm]);

    // Core folio 167: the to-hit column of the Damage Scale table, whose row the attacker declares.
    const cross = MGT2.CrossScaleAttack[
      (weapon?.system.scale === "spacecraft") ? "spacecraft" : "ground"];
    if (data.crossScale === true) terms.push([game.i18n.localize(cross.label), cross.dm]);
    return terms;
  }

  /** Core folios 77-79: a burst, full auto or a second weapon in the other hand forfeits aiming. */
  static #aiming(data) {
    const aim = MGT2.AttackModifiers.aiming;
    const forfeits = (MGT2.FireModes[data.fireMode]?.suppress === "aiming")
      || ((data.dualWeapons === true) && (MGT2.AttackModifiers.dualWeapons.suppress === "aiming"));
    return forfeits ? 0 : Math.min(aim.max, Math.max(0, MGT2Helper.getIntegerFromInput(data.aiming)));
  }

  /** Core p.79: a scoped weapon aimed before shooting is not held to the 100 m rule. */
  static #rangeThreshold(data, aiming) {
    return ((data["trait-scope"] === true) && (aiming > 0)) ? 0
      : MGT2Helper.getIntegerFromInput(data.rangeThreshold);
  }

  /**
   * The weapon's own traits, totalled the way the prompt showed them: an applied one is in whether
   * the player looked at it, an offered one only once confirmed, and a reminder never.
   * @returns {[string, number][]}
   */
  static #weaponTraitModifiers(data, weapon, strengthDM) {
    const terms = [];
    const distance = MGT2Helper.getNumberFromInput(data.distance);
    const threshold = TravellerActorSheet.#rangeThreshold(data, TravellerActorSheet.#aiming(data));
    for (const row of MGT2Helper.weaponTraitRows(weapon, strengthDM, distance, threshold)) {
      if (row.dm === 0) continue;
      if ((row.tone === "applied") || ((row.tone === "offered") && (data[row.name] === true))) {
        terms.push([row.term, row.dm]);
      }
    }
    return terms;
  }

  /** @this {TravellerActorSheet} */
  static async #onRoll(event, target) {
    return TravellerActorSheet.roll(this.actor, {
      roll: target.dataset.roll,
      characteristic: target.dataset.rollCharacteristic,
      skill: target.dataset.rollSkill,
      skillName: target.dataset.skillName ?? "",
      itemId: target.dataset.itemId
    }, this.token);
  }

  /**
   * Every check a Traveller makes, from the four things a control can name: the kind of roll, a
   * characteristic key, a skill Item id and any other Item id.
   * @param {string} [what.roll]            `initiative` | `characteristic` | `skill` | `psionic`
   * @param {string} [what.characteristic]  A characteristic key, for `roll: "characteristic"`
   * @param {string} [what.skill]           A `talent` Item id, or `NP` unskilled, for `roll: "skill"`
   * @param {string} [what.skillName]       The skill an `NP` roll is a check of, which the actor lacks
   * @param {string} [what.itemId]          Whatever else is being rolled, or `item` the Item itself
   * @param {Actor|null} [what.platform]    The vehicle a weapon is fired from, `from` naming the mount
   * @param {string|null} [what.difficulty] A `MGT2.Difficulty` key the caller's rule states
   * @param {object[]} [what.modifiers]     The caller's own waivable modifiers
   * @param {TokenDocument|null} [token]    The token this was rolled from, the platform's where there is one
   * @returns {Promise<ChatMessage|undefined>}
   */
  static async roll(actor, { roll = "", characteristic = "", skill = "", skillName = "", itemId = "", item = null,
    platform = null, from = "", difficulty = null, modifiers = [] } = {}, token = null) {
    // Core folio 139: a vehicle-mounted weapon fires on the person's skill, from where the vehicle stands.
    const mounted = Boolean(platform) && (item?.parent === platform);
    const rollOptions = {
      rollTypeName: game.i18n.localize("MGT2.RollPrompt.Roll"),
      rollObjectName: "",
      characteristics: RollPromptHelper.actorCharacteristics(actor),
      characteristic: "",
      skills: RollPromptHelper.actorSkills(actor),
      skill: "",
      // A caller's own sources join before the prompt is built, so they stay tickable beside the actor's.
      checkModifiers: [...RollPromptHelper.checkModifiers(actor, platform ? null : token),
        ...TravellerActorSheet.#platformModifiers(platform), ...modifiers],
      difficulty,
      damageFormula: null,
      // The prompt renders its blocks from what is rolled: a characteristic check is shorter than an attack.
      blocks: { skill: true, range: false, traits: false, psionic: false, attack: false,
        extended: false },
      // RH folio 115's brain ceiling, which only a robot answers with anything.
      ceiling: actor.system.taskCeiling,
      // Core p.79: Bulky and Very Bulky read the attacker's STR DM; a mount bears the weapon, so neither costs.
      strengthDM: mounted ? Infinity : (actor.system.characteristics.strength?.dm ?? 0)
    };

    const cardButtons = [];

    let itemObj = null;
    let isInitiative = false;
    if (roll === "initiative") {
      rollOptions.rollTypeName = game.i18n.localize("MGT2.RollPrompt.InitiativeRoll");
      rollOptions.characteristic = actor.system.config.initiative.characteristic;
      // Core p.85: a creature has no DEX and Fast Metabolism hands it the DM directly, so with no
      // characteristic named the whole figure is offered as a waivable modifier instead.
      const standing = rollOptions.characteristic
        ? actor.system.modifiers.initiative.dm : actor.system.initiative;
      rollOptions.checkModifiers = [...RollPromptHelper.checkModifiers(actor, token, { initiative: true }), ...modifiers];
      if (standing !== 0) {
        rollOptions.checkModifiers.push({ key: "initiative", label: "MGT2.Actor.Initiative", dm: standing });
      }
      // Core p.73: the ambush and the side's Tactics Effect, as the tracker's own roll adds them.
      const combatant = MGT2Combatant.forActor(actor, token);
      const ambush = MGT2.Ambush[combatant?.system?.ambush]?.dm ?? 0;
      if (ambush) rollOptions.checkModifiers.push({ key: "ambush", label: "MGT2.Combatant.Ambush", dm: ambush });
      const tactics = combatant?.system?.sideTactics ?? 0;
      if (tactics) rollOptions.checkModifiers.push({ key: "tactics", label: "MGT2.Combatant.Tactics", dm: tactics });
      isInitiative = true;
    } else if (roll === "characteristic") {
      rollOptions.characteristic = characteristic;
      rollOptions.rollTypeName = game.i18n.localize("MGT2.RollPrompt.CharacteristicRoll");
      rollOptions.rollObjectName = game.i18n.localize(actor.system.characteristicNames?.[characteristic]?.label
        || `MGT2.Characteristics.${characteristic}.name`);
      rollOptions.blocks.skill = false;
    } else {

      if (roll === "skill") {
        rollOptions.skill = skill;
        rollOptions.rollTypeName = game.i18n.localize("MGT2.RollPrompt.SkillRoll");
        if (skill === "NP") {
          rollOptions.skillName = skillName;
          rollOptions.rollObjectName = TravellerActorSheet.#unheldName(skillName);
        }
        else {
          itemObj = actor.items.get(skill) ?? null;
          if (!itemObj) return;
          if (MGT2Helper.psiBarred(actor, itemObj)) return ui.notifications.warn(game.i18n.localize("MGT2.Loss.PsiLost"));
          rollOptions.rollObjectName = MGT2Helper.skillLabel(itemObj.name);
        }
      } else {
        if (roll === "psionic") {
          rollOptions.rollTypeName = game.i18n.localize("MGT2.RollPrompt.PsionicRoll");
        }
      }

      if (itemObj === null && (item || itemId)) {
        itemObj = item ?? actor.getEmbeddedDocument("Item", itemId);
        rollOptions.rollObjectName = itemObj.attackName;
        if (platform)
          rollOptions.rollTypeName = from || platform.name;
        else if (itemObj.type === "weapon")
          rollOptions.rollTypeName = game.i18n.localize("TYPES.Item.weapon");
        else if (itemObj.type === "armor")
          rollOptions.rollTypeName = game.i18n.localize("TYPES.Item.armor");
        else if (itemObj.type === "computer")
          rollOptions.rollTypeName = game.i18n.localize("TYPES.Item.computer");
      }

      if (itemObj && roll === "psionic") {
        if (MGT2Helper.psiBarred(actor, itemObj)) return ui.notifications.warn(game.i18n.localize("MGT2.Loss.PsiLost"));
        // Core folio 229: "A Traveller with no PSI points cannot attempt to activate a power"; the
        // excess a spend pushes past zero can only exist when there was a reserve to start from.
        const reserve = actor.system.characteristics.psionic;
        const tracked = actor.system.isCharacteristicShown("psionic");
        if (tracked && (reserve.value <= 0)) {
          return ui.notifications.warn(game.i18n.format("MGT2.Errors.NoPsiPoints", { name: actor.name }));
        }

        rollOptions.rollObjectName = itemObj.name;
        rollOptions.talent = itemObj;
        // Core folio 229 pays for reach with the same points the power costs, so the strip belongs
        // beside the roll rather than on the item: it is a choice per use, like the fire mode.
        rollOptions.blocks.psionic = tracked;
        // Core p.229: activating a power is "a skill check using the appropriate skill, adding
        // their PSI DM" — the talent IS that skill, so it joins the list the prompt offers and is
        // preselected.
        rollOptions.skills.splice(1, 0, {
          _id: itemObj.id, name: itemObj.getRollDisplay(false), term: itemObj.name,
          dm: itemObj.system.level
        });
        rollOptions.skill = itemObj.id;
        if (MGT2Helper.hasValue(itemObj.system.psionic, "duration")) {
          cardButtons.push({
            label: game.i18n.localize("MGT2.Items.Duration"),
            formula: itemObj.system.psionic.duration,
            message: {
              objectName: itemObj.name,
              flavor: "{0} ".concat(game.i18n.localize(`MGT2.Durations.${itemObj.system.psionic.durationUnit}`))
            }
          });
        }
      }

      if (itemObj && Object.hasOwn(itemObj.system, "damage")) {
        // A weapon answers with the round in it, which may replace its damage outright: a 40mm
        // grenade in an Advanced Combat Rifle does the grenade's damage (Core p.127).
        rollOptions.damageFormula = itemObj.system.effective?.damage ?? itemObj.system.damage;
        if (itemObj.type === "disease") {
          if (itemObj.system.subType === "disease") {
            rollOptions.rollTypeName = game.i18n.localize("MGT2.DiseaseSubType.disease");
          } else if (itemObj.system.subType === "poison") {
            rollOptions.rollTypeName = game.i18n.localize("MGT2.DiseaseSubType.poison");
          }
        }
      }

      if (itemObj && Object.hasOwn(itemObj.system, "roll")) {
        if (MGT2Helper.hasValue(itemObj.system.roll, "characteristic")) {
          rollOptions.characteristic = itemObj.system.roll.characteristic;
        }

        if (MGT2Helper.hasValue(itemObj.system.roll, "skill")) {
          const bound = itemObj.system.roll.skill;
          // Core folio 58: another speciality of the same skill rolls at level 0.
          rollOptions.skill = RollPromptHelper.boundSkill(rollOptions.skills, bound)
            ?? MGT2Helper.skillFallback(actor.items, bound)?._id ?? rollOptions.talent?.id ?? bound;
        }

        if (MGT2Helper.hasValue(itemObj.system.roll, "difficulty")) {
          rollOptions.difficulty = itemObj.system.roll.difficulty;
        }

        // Core's animals print their attack skill as Melee (natural): a natural melee attack that
        // names no skill rolls the best match the creature holds, where it rolled unskilled.
        const melee = itemObj.system.effective?.range?.isMelee ?? itemObj.system.range?.isMelee;
        if ((itemObj.type === "weapon") && itemObj.system.natural && melee
          && !MGT2Helper.hasValue(itemObj.system.roll, "skill")) {
          rollOptions.skill = RollPromptHelper.boundSkill(rollOptions.skills, "Melee (Natural)")
            ?? MGT2Helper.skillFallback(actor.items, "Melee (Natural)")?._id ?? rollOptions.skill;
        }

        // Core p.72: a ranged attack is Gun Combat with DEX, a melee one Melee with STR or DEX.
        // A weapon that names no characteristic — every catalogued one does not — takes that
        // default, the better of the two for melee, where it rolled bare 2D.
        if ((itemObj.type === "weapon") && !mounted && (rollOptions.characteristic === "")) {
          const rollable = actor.system.rollableCharacteristics ?? [];
          const dm = key => actor.system.characteristics?.[key]?.dm ?? -Infinity;
          const candidates = (melee ? ["strength", "dexterity"] : ["dexterity"])
            .filter(key => rollable.includes(key));
          if (candidates.length) {
            rollOptions.characteristic = candidates.reduce((best, key) => (dm(key) > dm(best) ? key : best));
          }
        }
      }
      // Core folio 82: first aid is a Medic check with EDU, so a Medic skill naming none opens on it.
      if ((roll === "skill") && (rollOptions.characteristic === "") && MGT2Helper.isFirstAidSkill(itemObj?.name)
        && (actor.system.rollableCharacteristics ?? []).includes("education")) {
        rollOptions.characteristic = "education";
      }
      const listed = new Set(rollOptions.checkModifiers.map(source => source.key));
      rollOptions.checkModifiers.push(...(actor.system.itemRollSources?.(itemObj) ?? [])
        .filter(source => !listed.has(source.key)));
      if (mounted) rollOptions.skill = TravellerActorSheet.#gunnerySkill(actor);

      // Core p.229: the PSI DM is added to every power, so a talent that names no characteristic of
      // its own still gets one — but only where the sheet shows PSI at all.
      if ((roll === "psionic") && (rollOptions.characteristic === "")
        && actor.system.isCharacteristicShown("psionic")) {
        rollOptions.characteristic = "psionic";
      }

      // A disease, poison or wound forces one check and only one, so it stores it at
      // `system.difficulty` and has no `roll` block for the gate above to read (Core folio 80).
      if (itemObj?.type === "disease") {
        if (MGT2Helper.hasValue(itemObj.system, "difficulty")) {
          rollOptions.difficulty = itemObj.system.difficulty;
        }
        // Core folio 80: "The Traveller must make a series of END checks to resist the effects of
        // the disease", and "poisons operate in the same way".
        if (MGT2.EnduranceResisted.includes(itemObj.system.subType)
          && actor.system.rollableCharacteristics.includes("endurance")) {
          rollOptions.characteristic = "endurance";
        }
      }

      // The traits belong to any weapon; Core p.74's table is headed "Common Modifiers to Ranged
      // Attacks", so the range block belongs to a ranged one and to nothing else.
      if (itemObj?.type === "weapon") {
        rollOptions.weapon = itemObj;
        rollOptions.blocks.traits = (itemObj.system.effective.traits.length + itemObj.system.effective.attackDMs.length) > 0;
        rollOptions.blocks.range = itemObj.system.effective.range.isMelee !== true;
        if (rollOptions.blocks.range) {
          rollOptions.measured = TravellerActorSheet.#measureRange(platform ?? actor, token, itemObj);
        }
        // Core folio 78's pair is one-handed weapons of either kind, melee included: this outlives the range block.
        rollOptions.blocks.attack = true;
        const fireControl = (mounted ? platform : actor).system.fireControlFor?.(itemObj) ?? 0;
        if (fireControl) {
          rollOptions.checkModifiers = [...rollOptions.checkModifiers,
            { key: "fireControl", label: "MGT2.Items.FireControl", dm: fireControl }];
        }
        // Core folio 85 and folio 140, RH p.13: what the one target's size gives the attack — a
        // creature's Small or Large and a robot's to ranged attacks, a vehicle's to any.
        const targeted = Array.from(game.user?.targets ?? []);
        const targetDM = (targeted.length === 1) && (targeted[0].actor !== actor)
          ? (targeted[0].actor?.system.targetAttackDM?.(rollOptions.blocks.range) ?? 0) : 0;
        if (targetDM) {
          rollOptions.checkModifiers = [...rollOptions.checkModifiers,
            { key: "targetSize", label: "MGT2.Actor.TargetSize", dm: targetDM }];
        }
        // Core folio 81: in zero gravity a weapon without Zero-G owes an Athletics (dexterity) check, stated and unrolled.
        if (!mounted && (actor.system.gravityBand === MGT2.Microgravity.band)) {
          const traits = itemObj.system.effective?.traits ?? itemObj.system.traits;
          rollOptions.microgravity = {
            exempt: MGT2Helper.hasTrait(traits, MGT2.Microgravity.trait)
          };
        }
        // Core folio 77: the magazine is how many shots can be fired "before reloading is
        // necessary", so an empty one is refused here rather than allowed to drift negative.
        if (Magazines.counter(itemObj)?.ammo === 0) {
          return ui.notifications.warn(
            game.i18n.format("MGT2.Errors.WeaponEmpty", { name: itemObj.name }));
        }
        // CSC folio 137: PSI points a psi weapon may spend once it hits, up to what the reserve holds.
        const reserve = (itemObj.system.psionic?.damage && (actor.system.psiDamageDM !== null))
          ? actor.system.characteristics.psionic.value : 0;
        if (reserve > 0) rollOptions.psiWeapon = { reserve, ap: itemObj.system.psionic.ap };
      }

      // Core folio 58 makes characteristic checks and skill checks two different kinds of task
      // check, and only the second has a skill that can be missing.
      if (rollOptions.skill && !rollOptions.skills.some(entry => entry._id === rollOptions.skill)) {
        rollOptions.skill = "NP";
      }
      else if (!rollOptions.skill && (itemObj?.type === "weapon")) rollOptions.skill = "NP";
    }

    // Fills a gap and never closes one: every branch above has already had its say.
    if (characteristic && !rollOptions.characteristic) rollOptions.characteristic = characteristic;

    // Core folio 75 reaches any skill check running longer than a combat round, which is a fact
    // about the fiction and not about the Item — so only the two that cannot be one are withheld.
    rollOptions.blocks.extended = rollOptions.blocks.skill && !isInitiative
      && (itemObj?.type !== "weapon");

    const userRollData = await RollPromptHelper.roll(rollOptions);
    if ( !userRollData ) return; // dialog dismissed
    // The named skill stays on the card while the answer stays on `NP`; another row is that row's card.
    if (rollOptions.skillName && (userRollData.skill !== "NP")) {
      rollOptions.rollObjectName = rollOptions.skills.find(entry => entry._id === userRollData.skill)?.name
        ?? rollOptions.rollObjectName;
    }

    // Core p.74's attack modifiers and the weapon traits are this path's own terms; everything else
    // the prompt came back with is assembled the same way for any caller.
    const extra = [];
    // Core folio 78: DM-2 to the attack rolls of both weapons.
    if (rollOptions.blocks.attack && (userRollData.dualWeapons === true)) {
      extra.push([game.i18n.localize(MGT2.AttackModifiers.dualWeapons.label),
        MGT2.AttackModifiers.dualWeapons.dm]);
    }
    // VH2026 p.10: a called shot is DM-2 to the attack.
    if (rollOptions.blocks.attack && (userRollData.calledShot === true)) {
      extra.push([game.i18n.localize(MGT2.AttackModifiers.calledShot.label), MGT2.AttackModifiers.calledShot.dm]);
    }
    if (rollOptions.blocks.range) {
      extra.push(...TravellerActorSheet.#attackModifiers(userRollData, rollOptions.weapon));
    }
    if (rollOptions.blocks.traits) {
      extra.push(...TravellerActorSheet.#weaponTraitModifiers(
        userRollData, rollOptions.weapon, rollOptions.strengthDM));
    }
    const { formula: rollFormula, modifiers: rollModifiers, chainSources } =
      RollPromptHelper.terms(userRollData, actor, rollOptions.checkModifiers, extra);

    // "—" is a choice too: it clears the difficulty the weapon or the caller preset.
    if (Object.hasOwn(userRollData, "difficulty")) {
      rollOptions.difficulty = userRollData.difficulty ?? "";
    }

    const rollData = actor.getRollData();

    // Ahead of the magazine debit rather than left to `Checks.resolve`: a formula that cannot be
    // parsed must not spend the rounds first.
    if (!Roll.validate(rollFormula)) {
      ui.notifications.error(game.i18n.localize("MGT2.Errors.InvalidRollFormula"));
      return;
    }

    // Core folio 79: the fire mode decides what Auto does beyond forfeiting the aim.
    const auto = MGT2Helper.traitScore(
      rollOptions.weapon?.system.effective?.traits ?? rollOptions.weapon?.system.traits, "auto");
    const fireMode = (auto > 0) ? (MGT2.FireModes[userRollData.fireMode] ?? {}) : {};
    const attacks = fireMode.attacks ? auto : 1;
    const burst = fireMode.damage ? auto : 0;
    const rounds = fireMode.rounds ? fireMode.rounds * auto : 0;

    // Core folio 77 counts shots against the magazine, so an ordinary attack spends one round and
    // folio 79's two Auto modes spend what they are priced at — once for the whole salvo, since
    // full auto is one pull of the trigger however many attacks it makes.
    const magazine = Magazines.counter(rollOptions.weapon);
    const spend = magazine ? Math.max(1, rounds) : 0;
    if (magazine && (spend > magazine.ammo)) {
      return ui.notifications.warn(MGT2Helper.plural("MGT2.Errors.WeaponShort", magazine.ammo,
        { name: rollOptions.weapon.name, rounds: spend, ammo: magazine.ammo }));
    }
    let ammo = null;
    if (magazine) {
      const left = magazine.ammo - spend;
      await rollOptions.weapon.update({ "system.loaded": left });
      // A card is read by the table, so a locked round's spares stay off it.
      ammo = { left, magazine: magazine.magazine, spent: spend, spare: Magazines.spares(rollOptions.weapon, false).spare };
    }
    const targets = (itemObj?.type === "weapon") ? TravellerActorSheet.#targetsOf(platform ?? actor, token) : [];

    let posted;
    for (let attack = 1; attack <= attacks; attack++) {
      const scored = await Checks.resolve({
        formula: rollFormula, rollData,
        difficulty: rollOptions.difficulty, prompt: userRollData
      });
      if (!scored) return;
      const { effect, opposed } = scored;
      const carriesEffect = itemObj?.type === "weapon";

      // Core p.73: the Effect of the DEX or INT check IS the Initiative, not the total — and
      // *every* Traveller rolls their own.
      if (isInitiative) {
        // The tracker's own roll breaks ties on DEX the same way.
        const combatant = MGT2Combatant.forActor(actor, token);
        const dex = actor.system.characteristics?.dexterity?.enhanced ?? 0;
        if (combatant) await combatant.update({ initiative: effect + ((dex > 0) ? Number((dex / 100).toFixed(2)) : 0) });
      }

      // Core folio 75: the Effect is the verdict on the work — any failure costs the round, the
      // ruin rung costs the task.
      const sustained = MGT2Helper.getIntegerFromInput(userRollData.damageSustained);
      const extendedLine = (sustained > 0)
        ? game.i18n.localize(MGT2.ExtendedAction.outcomes[(effect >= 0) ? "kept"
          : ((effect <= MGT2.ExtendedAction.ruin) ? "ruined" : "lost")])
        : null;

      // Core p.82: first aid restores the Effect of a Medic check, minimum one point, and only once
      // "successfully applied" — a failed check restores nothing and spends nothing.
      const rolledSkill = (userRollData.skill && (userRollData.skill !== "NP"))
        ? actor.getEmbeddedDocument("Item", userRollData.skill) : null;
      // Core p.59: a check taken without the skill is still that skill's check, at DM-3, so an
      // unskilled answer reads by the skill it names.
      const rolledName = rolledSkill?.name ?? RollPromptHelper.expertRows(actor).find(row => row._id === userRollData.skill)?.term
        ?? ((userRollData.skill === "NP") ? (RollPromptHelper.namedSkill(rollOptions) || null) : null);
      const firstAidPoints = (MGT2Helper.isFirstAidSkill(rolledName) && (effect >= 0)) ? Math.max(1, effect) : 0;

      const mishapLine = carriesEffect
        ? await TravellerActorSheet.#combatMishap(scored, rolledSkill) : null;

      // Core folio 78: to grapple IS to make an opposed Melee check, so nothing on the prompt
      // declares one — the skill rolled and the Opposed row together are the declaration.
      const grapple = (opposed && (opposed.outcome !== "tie")
        && MGT2.Grapple.skills.some(name => MGT2Helper.matchesSkill(rolledName, name)))
        ? TravellerActorSheet.#grappleWinner(actor, opposed, effect) : null;

      // Core folio 229: the power is paid for now, out of the reserve, and the card states what it
      // cost.
      const psiLine = rollOptions.blocks.psionic
        ? await TravellerActorSheet.spendPsi(actor, rollOptions.talent, userRollData, effect)
        : null;

      // The damage payload stays a flag: it is the WEAPON's offer to a future defender, resolved on
      // another actor entirely, and it rides messages that are not checks.
      const flags = { mgt2: {} };

      // The round's traits; under the mishap rule a double 1 fails whatever the total (Companion folio 53).
      const traits = carriesEffect
        ? (itemObj.system.effective?.traits ?? itemObj.system.traits) : [];
      const failed = Rules.on("combatMishaps") && TravellerActorSheet.#doubleOne(scored);
      const hitEffect = carriesEffect ? MGT2Helper.attackEffect(effect, traits, failed) : 0;
      const psi = carriesEffect
        ? await TravellerActorSheet.#psiWeapon(actor, itemObj, userRollData, !failed && (effect >= 0)) : null;

      if ((hitEffect !== null) && rollOptions.damageFormula !== null && rollOptions.damageFormula !== "") {
        const dealt = MGT2Helper.damageTraits(traits, { weapon: carriesEffect ? itemObj : null });
        // Core p.85: Poison and Diseased on the animal mean "the animal's attacks are poisoned".
        if (carriesEffect && itemObj.system.natural) {
          const own = hazardTraits(actor.system.traits).filter(h => !dealt.hazards.some(w => w.key === h.key));
          dealt.hazards = [...dealt.hazards, ...own];
        }
        flags.mgt2.damage = {
          formula: rollOptions.damageFormula,
          rollObjectName: rollOptions.rollObjectName,
          rollTypeName: rollOptions.rollTypeName,
          // Core p.77: the attack's Effect, and a melee attack's STR DM; CSC folio 137: a psi weapon's PSI DM and points.
          effect: hitEffect,
          strengthDM: (carriesEffect && !mounted && itemObj.system.effective?.range.isMelee)
            ? actor.system.meleeDamageDM : 0,
          psiDM: psi?.dm ?? 0,
          psiPoints: psi?.points ?? 0,
          // Core folio 79: a burst adds the Auto score to the damage this attack deals.
          burst,
          // The rest of the pipeline's inputs, carried so that stages 2 to 6 can run on whoever was hit.
          scale: itemObj?.system.scale ?? actor.system.scale,
          ...dealt,
          ap: dealt.ap + (psi?.ap ?? 0),
          damageType: carriesEffect ? Array.from(itemObj.system.damageType ?? []) : []
        };
      }

      if (targets.length) flags.mgt2.targets = targets;
      if (firstAidPoints > 0) flags.mgt2.firstAid = { points: firstAidPoints };
      // A flag rather than a field on the check: like the damage payload it is an offer resolved
      // later and on another actor, and it rides no rule the schema validates.
      if (grapple) flags.mgt2.grapple = grapple;
      if (cardButtons.length > 0) flags.mgt2.buttons = cardButtons;

      posted = await Checks.post(scored, {
        actor,
        label: rollOptions.rollObjectName || rollOptions.rollTypeName || "",
        flags,
        mode: userRollData.rollMode,
        rollTypeName: rollOptions.rollTypeName,
        rollObjectName: rollOptions.rollObjectName,
        difficulty: rollOptions.difficulty,
        modifiers: rollModifiers,
        chainSources,
        showButtons: true,
        fireModeLine: TravellerActorSheet.#fireModeLine({ burst, rounds, attack, attacks }),
        ammo: (attack === 1) ? ammo : null,
        psiLine: psi?.line ?? psiLine,
        extendedLine,
        mishapLine,
        grapple,
        showRollDamage: Boolean(flags.mgt2.damage),
        damageCarriesEffect: carriesEffect,
        firstAidPoints,
        cardButtons
      });
    }
    return posted;
  }

  /** `Stealth · Not proficient`, or the bare label when no skill is named. */
  static #unheldName(skillName) {
    const untrained = game.i18n.localize("MGT2.Items.NotProficient");
    return skillName ? game.i18n.format("MGT2.RollPrompt.UnheldNamed", { skill: MGT2Helper.skillLabel(skillName), untrained })
      : untrained;
  }

  /** A vehicle's standing rows on a shot fired from it: dogfight, evasive, and its own DM under its name. */
  static #platformModifiers(platform) {
    const check = platform?.system.modifiers?.check;
    if (!check) return [];
    const standing = check.custom + check.effect;
    return [...(check.sources ?? []), ...(standing ? [{ key: "platform", label: platform.name, dm: standing }] : [])];
  }

  /** Heavy Weapons (vehicle) as held, or folio 58's fallback on the skill's other specialities. */
  static #gunnerySkill(actor) {
    const names = MGT2.VehicleGunnerySkills;
    const held = actor.items.find(item => (item.type === "talent") && (item.system.subType === "skill")
      && names.some(name => MGT2Helper.matchesSkillItem(item, name)));
    return held?.id ?? names.map(name => MGT2Helper.skillFallback(actor.items, name)).find(Boolean)?._id ?? "NP";
  }

  /** Who won the grapple and by how much. @returns {{winner: string, effect: number}} */
  static #grappleWinner(actor, opposed, effect) {
    const winner = (opposed.outcome === "won") ? actor.name
      : (game.messages.get(opposed.message)?.speaker?.alias || opposed.label);
    return { winner, effect: Math.max(effect, opposed.effect) };
  }

  /**
   * Companion p.53: a double 1 that is also a failure, read on 2D + the weapon skill — so a higher
   * skill lands a milder row. @returns {Promise<string|null>}
   */
  static async #combatMishap(scored, skill) {
    if (!Rules.on("combatMishaps") || (scored.effect >= 0) || !TravellerActorSheet.#doubleOne(scored)) return null;

    const level = Math.max(0, skill?.system.level ?? 0);
    const roll = await new Roll(`2d6${MGT2Helper.getFormulaDM(level)}`).roll();
    const row = MGT2.CombatMishaps.find(entry => (entry.max === null) || (roll.total <= entry.max));
    return game.i18n.format("MGT2.CombatMishaps.Line",
      { total: roll.total, result: game.i18n.localize(row.label) });
  }

  static #doubleOne(scored) {
    const dice = (scored.roll.dice[0]?.results ?? []).filter(result => result.active);
    return (dice.length === 2) && dice.every(result => result.result === 1);
  }

  /** What the card says about the fire mode (Core folio 79). @returns {string|null} */
  static #fireModeLine({ burst, rounds, attack, attacks }) {
    if (burst > 0) {
      return MGT2Helper.plural("MGT2.Chat.Roll.FireModeBurst", rounds,
        { score: MGT2Helper.signed(burst), rounds });
    }
    if (attacks > 1) {
      return MGT2Helper.plural(
        (attack === 1) ? "MGT2.Chat.Roll.FireModeFullAuto" : "MGT2.Chat.Roll.FireModeFullAutoNext",
        rounds, { attack, attacks, rounds });
    }
    return null;
  }

  /**
   * Core folio 229: "They must also spend the listed number of PSI points if they succeed or one
   * point if they fail.
   * @returns {Promise<string|null>}   What the card says about the spend
   */
  static async spendPsi(actor, talent, data, effect) {
    const listed = Math.max(0, talent?.system.psionic?.cost ?? 0);
    const points = (effect >= 0) ? listed * (MGT2Helper.getIntegerFromInput(data.psiBoost) || 1) : 1;
    const spent = await actor.system.spendPsi(points);
    if (!spent) return null;
    return game.i18n.format(
      spent.damage > 0 ? "MGT2.Chat.Roll.PsiSpentDamage" : "MGT2.Chat.Roll.PsiSpent", spent);
  }

  /** CSC folio 137: a psi weapon's PSI DM, the points spent on a hit, and the AP both buy, or null. */
  static async #psiWeapon(actor, weapon, data, hit) {
    const psionic = weapon?.system.psionic;
    const dm = psionic?.damage ? actor.system.psiDamageDM : null;
    if (dm === null) return null;
    const asked = Math.min(Math.max(0, MGT2Helper.getIntegerFromInput(data.psiPoints)),
      actor.system.characteristics.psionic?.value ?? 0);
    const spent = (hit && (asked > 0)) ? await actor.system.spendPsi(asked) : null;
    const points = spent?.spent ?? 0;
    return { dm, points, ap: (psionic.ap ?? 0) * (Math.max(0, dm) + points),
      line: spent ? game.i18n.format("MGT2.Chat.Roll.PsiSpent", spent) : null };
  }

  /** @this {TravellerActorSheet} */
  static async #onItemCreate(event, target) {
    const data = {
      name: target.dataset.createName,
      type: target.dataset.typeItem
    };

    if (target.dataset.subtype) {
      data.system = { subType: target.dataset.subtype };
    }
    // A `component` discriminates on `category` where every other type uses `subType`, and the
    // ship's Computer block creates one of those.
    if (target.dataset.category) {
      data.system = { ...data.system, category: target.dataset.category };
    }
    // The statblock's Attacks block lists natural weapons only: a plain one landed under Weapons.
    if (target.dataset.natural) {
      data.system = { ...data.system, natural: true, equipped: true, tl: "NA", range: { isMelee: true } };
    }
    // Storage creates INTO the picker's container; without this the row would land on hand and
    // vanish from the panel that made it.
    if (target.dataset.store) {
      const container = await this.#dropInContainer();
      if (!container) return;
      data.system = { ...data.system, container: { id: container._id } };
    }

    const item = await getDocumentClass("Item").create(data, { parent: this.actor });
    // A play-mode row offers the eye and not the pencil, so a blank Item created there would be a
    // dead end: the create carries the whole of the authoring and opens the sheet to take it
    //.
    if (item && !this.isEditMode) {
      await item.sheet.render({ force: true, mode: this.constructor.MODES.EDIT });
    }
    return item;
  }

  /** @this {TravellerActorSheet} */
  static #onItemEdit(event, target) {
    const item = this.actor.items.get(TravellerActorSheet.#itemId(target));
    return item?.sheet.render({ force: true });
  }

  /** @this {TravellerActorSheet} */
  static async #onItemDelete(event, target) {
    const item = this.actor.items.get(TravellerActorSheet.#itemId(target));
    if ( item?.type !== "container" ) return this.actor.deleteEmbeddedDocuments("Item", [TravellerActorSheet.#itemId(target)]);
    // The Storage tab's trash, from the row: a bag is emptied onto the actor, never deleted with its contents.
    return this.#deleteContainer(item.id);
  }

  /** @this {TravellerActorSheet} */
  static #onItemEquip(event, target) {
    const item = foundry.utils.duplicate(this.actor.getEmbeddedDocument("Item", TravellerActorSheet.#itemId(target)));
    item.system.equipped = !item.system.equipped;
    return this.actor.updateEmbeddedDocuments("Item", [item]);
  }

  /** @this {TravellerActorSheet} */
  static #onItemPower(event, target) {
    const item = this.actor.items.get(TravellerActorSheet.#itemId(target));
    return item?.update({ "system.active": !item.system.active });
  }

  /** @this {TravellerActorSheet} */
  static async #onItemStorageIn(event, target) {
    const item = foundry.utils.duplicate(this.actor.getEmbeddedDocument("Item", TravellerActorSheet.#itemId(target)));
    if (item.type === "container") {
      item.system.onHand = false;
    } else {
      const container = await this.#dropInContainer();
      if (!container) return;
      item.system.container.id = container._id;
      if ("equipped" in item.system) item.system.equipped = false;
    }
    return this.actor.updateEmbeddedDocuments("Item", [item]);
  }

  /**
   * Where a stored item lands: the picker's choice, or the first container, or a new one where the
   * Traveller has none.
   * @returns {Promise<object|null>}   Null once the refusal has been reported
   */
  async #dropInContainer() {
    const containers = this.actor.getContainers();
    const container = this.viewState.dropIn
      ? containers.find(x => x._id === this.viewState.dropIn)
      : containers[0] ?? await getDocumentClass("Item").create(
        { name: game.i18n.localize("MGT2.Actor.NewContainer"), type: "container" }, { parent: this.actor });

    if (!container) return null;
    if (container.isLocked && !game.user.isGM) {
      ui.notifications.error(game.i18n.localize("MGT2.Errors.LockedContainer"));
      return null;
    }
    return container;
  }

  /** @this {TravellerActorSheet} */
  static #onItemStorageOut(event, target) {
    const item = foundry.utils.duplicate(this.actor.getEmbeddedDocument("Item", TravellerActorSheet.#itemId(target)));
    item.system.container.id = "";
    return this.actor.updateEmbeddedDocuments("Item", [item]);
  }

  /** @this {TravellerActorSheet} */
  static #onSoftwareEject(event, target) {
    const item = foundry.utils.duplicate(this.actor.getEmbeddedDocument("Item", TravellerActorSheet.#itemId(target)));
    item.system.software.computerId = "";
    return this.actor.updateEmbeddedDocuments("Item", [item]);
  }

  #fitsOnRow(item) {
    return fitsWeapon(item) && (isAccessory(item) || this.constructor.SECONDARIES);
  }

  static #onItemUnfit(event, target) {
    return this.actor.items.get(TravellerActorSheet.#itemId(target))?.update({ "system.fittedTo": "" });
  }

  /** @this {TravellerActorSheet} */
  static #onContainerCreate() {
    return getDocumentClass("Item").create({ name: game.i18n.localize("MGT2.Actor.NewContainer"), type: "container" },
      { parent: this.actor });
  }

  /** @this {TravellerActorSheet} */
  static #onContainerEdit() {
    const container = this.actor.items.get(this.viewState.view);
    return container?.sheet.render({ force: true });
  }

  /** @this {TravellerActorSheet} */
  static async #onContainerDelete() {
    return this.#deleteContainer(this.viewState.view);
  }

  /** Delete a container, its contents moved out onto the actor first. */
  async #deleteContainer(id) {
    const containers = this.actor.getContainers();
    const container = containers.find(x => x._id === id);
    if ( !container ) return;
    // A player neither deletes a locked case nor empties what it withholds onto themselves.
    if ( !game.user.isGM && this.actor.items.get(container._id)?.isLocked ) {
      return void ui.notifications.error(game.i18n.localize("MGT2.Errors.LockedContainer"));
    }

    // Loose items that referenced this container so they are not orphaned.
    const containerItems = this.actor.items.filter(x => Object.hasOwn(x.system, "container") && x.system.container.id === container._id);
    if (containerItems.length > 0) {
      await this.actor.updateEmbeddedDocuments("Item",
        containerItems.map(item => ({ _id: item.id, "system.container.id": "" })));
    }

    const view = (this.viewState.view === container._id) ? { view: "" } : {};
    if (this.viewState.dropIn === container._id) {
      const remaining = containers.filter(x => x._id !== container._id);
      view.dropIn = remaining.length > 0 ? remaining[0]._id : "";
    }

    await this.actor.deleteEmbeddedDocuments("Item", [container._id]);
    return this.setViewState(view);
  }

  /** A skill group grants its rows and leaves no copy on the actor. */
  async _grantSkillset({ name, system, rows = system?.rows ?? [] }) {
    const { granted, held, cut } = await Grants.grantGroup(this.actor, { name, rows });
    const lines = [MGT2Helper.plural("MGT2.Actor.SkillsetGranted", granted, { group: name })];
    if (held) lines.push(MGT2Helper.plural("MGT2.Actor.SkillsetHeld", held));
    // In creation a row can be stopped at level 4 or by the cap: said, so the toast never reads as a full grant.
    if (cut) lines.push(MGT2Helper.plural("MGT2.Actor.SkillsetCut", cut));
    ui.notifications[cut ? "warn" : "info"](lines.join(" · "));
    return true;
  }

  /** @inheritDoc */
  async _onDrop(event) {
    const dropData = MGT2Helper.getDataFromDropEvent(event);
    if (!dropData) return false;
    if (Hooks.call("dropActorSheetData", this.actor, this, dropData) === false) return false;
    if (!this.isEditable) return false;

    const sourceItemData = await MGT2Helper.getItemDataFromDropData(dropData);
    // By owner, not by id: two Travellers imported from one entry hold items with the same ids.
    const own = sourceItemData.parent === this.actor;

    if (sourceItemData.type === "skillset") {
      if (this.constructor.TAKES_SKILLSET) return this._grantSkillset(sourceItemData);
      ui.notifications.warn(game.i18n.format("MGT2.Errors.NotForThisSheet",
        { type: game.i18n.localize(CONFIG.Item.typeLabels.skillset) }));
      return false;
    }

    // Simple drop — a species included: `SpeciesData`'s own hooks own the link.
    if (this.constructor.DROP_ITEM_SIMPLE.has(sourceItemData.type)) {
      // A move, not a copy: `stripIds` would leave the duplicate unrecognisable downstream.
      if (own) return false;
      if ((sourceItemData.type === "career") && !(await Chargen.acceptsCareer(this.actor, sourceItemData))) return false;
      const data = MGT2Helper.stripIds(sourceItemData);
      if (sourceItemData.pack) foundry.utils.setProperty(data, "_stats.compendiumSource", sourceItemData.uuid);
      await this.actor.createEmbeddedDocuments("Item", [data]);
      return true;
    }

    // What is left is the inventory, which places into containers and loads into machines.
    // A type this sheet has no place for says so, as the ship's does, rather than vanishing.
    if (!this.constructor.DROP_ITEM_TYPES.has(sourceItemData.type)) {
      ui.notifications.warn(game.i18n.format("MGT2.Errors.NotForThisSheet",
        { type: game.i18n.localize(CONFIG.Item.typeLabels[sourceItemData.type] ?? sourceItemData.type) }));
      return false;
    }

    // Every inventory row carries the id, whether it is a drag source or a drop target.
    const target = event.target.closest("[data-item-id]");
    let targetId = null;
    let targetItem = null;

    if (target !== null && target !== undefined) {
      targetId = target.dataset.itemId;
      targetItem = this.actor.getEmbeddedDocument("Item", targetId);
    }

    let sourceItem = own ? this.actor.items.get(sourceItemData.id) : null;
    if (sourceItem) { // same actor item move
      if (targetItem === null || targetItem === undefined) return false;

      sourceItem = foundry.utils.duplicate(sourceItem);
      if (sourceItem._id === targetId) return false; // Same item

      if ((targetItem.type === "weapon") && this.#fitsOnRow(sourceItem)) {
        if (sourceItem.system.fittedTo === targetId) return false;
        await this.actor.items.get(sourceItem._id).update({ "system.fittedTo": targetId });
        return true;
      } else if (targetItem.type === "item" || targetItem.type === "equipment") {
        // SOFTWARE --> COMPUTER
        if (targetItem.system.subType === "software" && sourceItem.system.software) {
          sourceItem.system.software.computerId = targetItem.system.software.computerId;
        } else {
          sourceItem.system.container.id = targetItem.system.container.id;
        }
        await this.actor.updateEmbeddedDocuments('Item', [sourceItem]);
        return true;
      } else if (MGT2Helper.runsSoftware(targetItem)) {
        if (!sourceItem.system.software) return false;   // only software loads into a machine
        sourceItem.system.software.computerId = targetId;
        await this.actor.updateEmbeddedDocuments('Item', [sourceItem]);
        return true;
      } else if (targetItem.type === "container") {
        // locked refuse
        if (targetItem.isLocked && !game.user.isGM)
          ui.notifications.error(game.i18n.localize("MGT2.Errors.LockedContainer"));
        // A bag cannot end up inside itself, at any remove.
        else if (targetItem.containerChain.some(c => c.id === sourceItem._id))
          ui.notifications.error(game.i18n.localize("MGT2.Errors.ContainerRecursive"));
        else {
          sourceItem.system.container.id = targetId;
          await this.actor.updateEmbeddedDocuments('Item', [sourceItem]);
          return true;
        }
      }
    } else {
      // Copy from another collection, bought at its listed cost when the world asks for it (Core p.97).
      let stored = "";
      if (targetItem !== null) {
        if (targetItem.type === "container") {
          if (!targetItem.isLocked || game.user.isGM) stored = targetId;
        } else if (Object.hasOwn(targetItem.system, "container")) {
          stored = targetItem.system.container.id;   // dropped beside it, so stored with it
        }
      }

      const fitTo = ((targetItem?.type === "weapon") && this.#fitsOnRow(sourceItemData)) ? targetItem.id : "";
      if (fitTo && secondaryRefused(sourceItemData, targetItem, await sourceItemData.getFitted())) {
        ui.notifications.error(game.i18n.localize("MGT2.Errors.FitDepth"));
        return false;
      }
      const toCreate = await copyItemWithContents(sourceItemData, stored, 0, fitTo);
      if (!this.constructor.SECONDARIES) {
        for (const entry of toCreate) if ((entry.type === "weapon") && entry.system?.fittedTo) entry.system.fittedTo = "";
      }
      const head = toCreate[0];

      // SOFTWARE --> COMPUTER: software follows the machine it was dropped on, not a container.
      if (head.system.software && (targetItem !== null)) {
        if (MGT2Helper.runsSoftware(targetItem)) head.system.software.computerId = targetItem._id;
        else if (targetItem.system.software) head.system.software.computerId = targetItem.system.software.computerId;
      }

      const deal = await Purchase.confirm(this.actor, toCreate, sourceItemData);
      if (!deal) return false;
      if (deal.pay) return Purchase.pay(this.actor, toCreate);
      await this.actor.createEmbeddedDocuments("Item", toCreate, { keepId: true });
    }
    return true;
  }
}

/**
 * The NPC sheet — one class for both presets, because `subType` is a preset and not a branch.
 * @extends {TravellerActorSheet}
 */
export class NpcActorSheet extends TravellerActorSheet {

  /** @inheritDoc */
  static GUIDE_TOPIC = "npc";

  /** @inheritDoc */
  static SKILLS_PART = "panel";

  /** @inheritDoc */
  static DEFAULT_OPTIONS = {
    classes: ["npc"],
    position: { width: 840, height: 720 },
    actions: {
      reactionRoll: NpcActorSheet.#onReactionRoll,
      applySize: NpcActorSheet.#onApplySize,
      addArmour: NpcActorSheet.#onAddArmour,
      skillsetFill: NpcActorSheet.#onSkillsetFill
    }
  };

  /** @inheritDoc */
  static PARTS = {
    header: { template: `${PARTS_PATH}/npc/header.html` },
    characteristics: {
      template: `${PARTS_PATH}/parts/characteristics.html`,
      templates: [`${PARTS_PATH}/parts/characteristic.html`]
    },
    panel: {
      template: `${PARTS_PATH}/npc/panel.html`,
      templates: [`${PARTS_PATH}/npc/inventory.html`, `${PARTS_PATH}/parts/tabs-nav.html`,
        `${PARTS_PATH}/parts/armour-rows.html`, `${PARTS_PATH}/parts/species.html`,
        `${PARTS_PATH}/parts/attack-card.html`, "systems/mgt2/templates/items/blocks/traits.html",
        ...GEAR_PARTIALS, ...SKILL_PARTIALS],
      scrollable: ['.tab[data-group="npc"].active']
    }
  };

  /** The statblock a fight is read off, then what is carried and not fought with. @inheritDoc */
  static TABS = {
    npc: {
      initial: "sheet",
      tabs: [
        { id: "sheet", cssClass: "item tab-select", icon: "fa-solid fa-address-card", label: "MGT2.Actor.npc.TabSheet" },
        { id: "gear", cssClass: "item tab-select", icon: "fa-solid fa-briefcase-blank", label: "MGT2.Actor.Inventory" }
      ]
    }
  };

  /** The Fight or Flight roll is the one action this sheet adds. */
  static #REACT_FORMULA = "2d6";

  /**
   * A creature has no characteristics column at all: its whole pool is Hits and the header prints
   * it, so the part is dropped rather than rendered empty and the grid drops the column with it.
   * @inheritDoc
   */
  _configureRenderOptions(options) {
    // A referee opening an NPC that holds nothing yet has come to fill it in.
    if ( options.isFirstRender && (this._mode === null) && (options.mode === undefined)
      && this.canEditContent && this.#isBlank ) options.mode = this.constructor.MODES.EDIT;
    super._configureRenderOptions(options);
    if ( options.renderContext && !options.isFirstRender ) {
      options.parts = Object.keys(this.constructor.PARTS);
    }
    if ( this.actor.system.subType === "creature" ) {
      options.parts = options.parts.filter(part => part !== "characteristics");
    }
  }

  /** @inheritDoc */
  async _prepareContext(options) {
    const context = await super._prepareContext(options);
    const system = this.actor.system;
    const creature = system.subType === "creature";

    context.isCreature = creature;
    context.choices = {
      subTypes: MGT2.NpcSubTypes,
      diets: MGT2.Diets,
      patterns: MGT2.Reactions,
      experience: MGT2.ExperienceLevels,
      attitudes: MGT2.Attitudes,
      speedBands: MGT2.SpeedBands
    };

    // The natural attacks print in the statblock header; anything else the creature is carrying
    // stays an ordinary inventory row.
    context.naturals = context.weapons.filter(w => w.system.natural === true);
    context.carried = context.weapons.filter(w => w.system.natural !== true);

    context.npc = {
      reaction: NpcActorSheet.#reaction(system),
      size: NpcActorSheet.#size(system),
      experience: system.experienceRow,
      attitudeTone: ATTITUDE_TONES[system.attitude] ?? "",
      flyBand: NpcActorSheet.#speedBandLabel(system.speed.fly),
      armourConditional: NpcActorSheet.#armourConditional(system),
      track: NpcActorSheet.#track(system),
      // Play mode folds what holds nothing into one line; edit mode keeps every block to fill in.
      vacant: { attacks: !context.naturals.length, biography: MGT2Helper.isBlankHtml(system.biography),
        notes: MGT2Helper.isBlankHtml(system.notes) }
    };

    // A computer in a container has its one row under it.
    context.computers = context.computers.filter(view => !view.system.container?.id);
    context.gear = this.#prepareGear(context);
    // A creature that carries nothing has no Inventory to open in play.
    const drawn = !creature || this.isEditMode || (context.gear.count > 0);
    if ( !drawn ) this.tabGroups.npc = "sheet";
    // The parent overwrites `context.tabs` with the character sheet's two groups.
    context.tabs = this._prepareTabs("npc");
    if ( drawn ) context.tabs.gear.badge = context.gear.count;
    else delete context.tabs.gear;
    return context;
  }

  /** Reading is not taking. @inheritDoc */
  _canDragStart(selector) {
    return this.isEditable;
  }

  /**
   * The Inventory tab: every Item the Sheet tab draws no row for, each listed once.
   * @returns {object}   `count` is the rows this viewer is shown, a case that withholds its contents being one
   */
  #prepareGear(context) {
    const carried = context.items.filter(view => view.type !== "container");
    // A suit, or an accessory fitted to a weapon, runs programs and has no row in this tab to draw them under.
    const unseen = [...context.armors, ...[...context.weapons, ...context.containerItems].flatMap(view => view.fitted ?? [])];
    const stored = this.#storedRows(context);
    const programs = [...context.softwares, ...unseen.flatMap(host => host.subItems ?? [])]
      .sort(MGT2Helper.compareByName);
    const hosts = [...context.equipments, ...context.computers, ...context.augments];
    const { weight, encumbrance } = this.actor.system.inventory;
    return {
      carried, programs, stored,
      boxes: stored.length + context.withheldCases.length,
      count: carried.length + programs.length + stored.length + context.withheldCases.length
        + hosts.reduce((sum, host) => sum + 1 + (host.subItems?.length ?? 0), 0),
      weight,
      limit: (Rules.on("encumbrance") && this.actor.system.hasLoadLimit) ? MGT2Helper.formatWeight(encumbrance.normal) : "",
      readonly: !this.isEditable
    };
  }

  /** The containers this viewer may open, each over its contents at any depth and a computer over its programs, then the orphans. */
  #storedRows(context) {
    const items = this.actor.items;
    const inside = Map.groupBy(context.containerItems, view => view.system.container.id);
    const withheld = view => !game.user.isGM && items.get(view._id).isLocked;
    const rows = [];
    const add = (view, depth) => {
      if ( withheld(view) ) return;
      const box = view.type === "container";
      rows.push({ ...view, box, depth, unstore: Boolean(view.system.container?.id), locked: box && view.system.locked,
        carried: box && !depth && view.system.onHand });
      if ( box ) for ( const held of inside.get(view._id) ?? [] ) add(held, depth + 1);
      for ( const program of (view.hostsSoftware && view.subItems.toSorted(MGT2Helper.compareByName)) || [] ) rows.push({ ...program, program: true, depth: depth + 1 });
    };
    for ( const view of context.actorContainers ) if ( !view.system.container?.id ) add(view, 0);
    for ( const view of context.containerItems ) {
      if ( !items.has(view.system.container.id) ) add(Object.assign(view, { orphan: true }), 0);
    }
    return rows;
  }

  /** Fight or Flight, ready to render: the two thresholds, and whatever the referee has to settle. */
  static #reaction(system) {
    const row = system.reaction;
    if ( !row ) return null;
    return {
      label: row.label,
      flee: row.flee, attack: row.attack, altAttack: row.altAttack,
      thresholds: Boolean(row.flee || row.attack || row.altAttack),
      gate: row.gate ? `MGT2.Reactions.Gates.${row.gate}` : null,
      fleeGate: row.fleeGate ? `MGT2.Reactions.Gates.${row.fleeGate}` : null
    };
  }

  /** No item, no trait, no characteristic and no biography: an actor just created. */
  get #isBlank() {
    const system = this.actor.system;
    // The creature preset's own Athletics 0 and Survival 0 (Core p.84) do not make it filled in.
    const assumed = item => (item.type === "talent") && !item.system.level
      && NpcData.CREATURE_SKILLS.some(name => MGT2Helper.matchesSkill(item.name, name));
    return this.actor.items.every(assumed) && !Object.values(system.ownTraits ?? []).length
      && system.characteristicKeys.every(key => !system.characteristics[key].base)
      && MGT2Helper.isBlankHtml(system.biography);
  }

  /** The stored size DM beside the row the Animal Size table would have suggested. */
  static #size(system) {
    const band = system.sizeBand;
    const dm = system.sizeDM;
    return {
      dm, band,
      stored: dm !== 0,
      agrees: !band || (band.dm === dm)
    };
  }

  /** `Armour (+7, +10 vs. lasers)`: the second score, and the damage types it is added against. */
  static #armourConditional(system) {
    const trait = system.traitMap.armour;
    const slot = name => trait?.params.find(p => p.slot === name)?.value ?? "";
    if ( slot("conditionalScore") === "" ) return null;
    const types = traitConditional(trait)?.types ?? [];
    return {
      score: slot("conditionalScore"), condition: slot("condition"), applied: types.length > 0,
      types: types.map(type => game.i18n.localize(MGT2.DamageTypes[type])).join(", ")
    };
  }

  static #speedBandLabel(band) {
    if ( (band === null) || (band === undefined) ) return null;
    return Object.values(MGT2.SpeedBands)[band] ?? null;
  }

  /** The pool drawn on the stored wound. */
  static #track(system) {
    const hits = system.characteristics.hits;
    if ( system.hitsInForce || !(hits.max > 0) || !system.damageChain.includes("hits") ) return null;
    const scale = 2 * hits.max;
    const pct = points => Math.min(100, Math.max(0, Math.round((points / scale) * 100)));
    const states = system.states;
    const marks = [
      { at: 25, label: "MGT2.Actor.npc.DrivenOff", hit: states.drivenOff },
      { at: 45, label: "MGT2.Actor.Unconscious", hit: states.unconscious },
      { at: 50, label: "MGT2.Actor.Dead", hit: states.dead },
      { at: 100, label: "MGT2.Actor.npc.Destroyed", hit: states.destroyed }
    ];
    // Marks closer than a label is wide share one caption, centred between them.
    const labels = [];
    for ( const mark of marks ) {
      const last = labels.at(-1);
      if ( last && ((mark.at - last.to) < 12) ) {
        Object.assign(last, { to: mark.at, hit: last.hit || mark.hit });
        last.text.push(game.i18n.localize(mark.label));
      }
      else labels.push({ from: mark.at, to: mark.at, hit: mark.hit, text: [game.i18n.localize(mark.label)] });
    }
    return {
      wound: pct(hits.damage),
      stun: pct(system.stun),
      stunFrom: pct(hits.damage - system.stun),
      marks,
      labels: labels.map(label => ({ at: (label.from + label.to) / 2, hit: label.hit, text: label.text.join(" · "),
        anchor: (label.to === 100) ? "end" : ((label.from === 0) ? "start" : "") }))
    };
  }

  /** @inheritDoc */
  async _onRender(context, options) {
    await super._onRender(context, options);
    // The grid drops the characteristics column on the creature preset, and the blocks that only
    // one preset owns are gated in the templates; both read this.
    this.element.dataset.preset = this.actor.system.subType;
    // Switching the preset leaves the part that is no longer rendered behind: ApplicationV2 only
    // ever replaces the parts it rendered, and the grid has no cell left to put this one in.
    if ( this.actor.system.subType === "creature" ) {
      this.element.querySelector('[data-application-part="characteristics"]')?.remove();
    }
    this.element.querySelector("select[data-fly]")
      ?.addEventListener("change", event => this.#setFly(event.currentTarget.value));
    // A closed editor opens on a click anywhere in it, not only on the toggle that shows on hover.
    if ( this.isEditMode ) {
      for ( const editor of this.element.querySelectorAll(".mgt2-npc-panel prose-mirror[toggled]") ) {
        editor.addEventListener("click", event => {
          if ( editor.classList.contains("active") || event.target.closest("a, button") ) return;
          editor.querySelector("button.toggle")?.click();
        });
      }
    }
  }

  /** Write the Animal Size row's trait (Core p.89), in place of whichever size trait was stored. */
  static async #onApplySize() {
    await this.submit();
    const system = this.actor.system;
    const band = system.sizeBand;
    if ( !band ) return;
    const kept = Object.values(system.ownTraits ?? []).filter(t => !["small", "large"].includes(t.key))
      .map(t => ({ ...t }));
    const name = (band.trait === "large") ? "Large" : "Small";
    const traits = band.trait
      ? appendTraitText(kept, `${name} (${(band.dm > 0) ? "+" : ""}${band.dm})`, system.traitFamily) : kept;
    return this.actor.update({ "system.traits": traits });
  }

  /**
   * The Fly select writes the Flyer trait, which is where Core p.85 puts the Speed Band: two inputs
   * for one fact disagreed. A blank choice takes the trait away.
   * @param {string} index   The band's position in `MGT2.SpeedBands`, or ""
   */
  async #setFly(index) {
    await this.submit();
    const system = this.actor.system;
    const kept = Object.values(system.ownTraits ?? []).filter(t => t.key !== "flyer").map(t => ({ ...t }));
    const key = (index === "") ? null : Object.keys(MGT2.SpeedBands)[Number(index)];
    const traits = key ? appendTraitText(kept, `Flyer (${key})`, system.traitFamily) : kept;
    return this.actor.update({ "system.traits": traits, "system.speed.fly": key ? Number(index) : null });
  }

  /** A creature's Protection is its Armour trait (Core p.85): add it if missing, then put the cursor in its score. */
  static async #onAddArmour() {
    await this.submit();
    const own = () => Object.values(this.actor.system.ownTraits ?? []);
    if ( !own().some(t => t.key === "armour") ) {
      await this.actor.update({ "system.traits": appendTraitText(own(), "Armour", this.actor.system.traitFamily) });
      await this.render();
    }
    const index = own().findIndex(t => t.key === "armour");
    const input = this.element.querySelector(
      `.codes [data-trait-index="${index}"] input[name$=".params.0.value"]`);
    input?.focus();
    input?.select();
  }

  /** The drop's grant, picked from a list instead of dragged from the sidebar. */
  static async #onSkillsetFill() {
    if ( !this.isEditable ) return;
    await this.submit();
    const groups = await Package.groups();
    if ( !groups.length ) return ui.notifications.warn(game.i18n.localize("MGT2.Actor.SkillsetNone"));
    const label = game.i18n.localize("MGT2.Actor.SkillsetFill");
    const picked = await foundry.applications.api.DialogV2.prompt({
      classes: ["mgt2"],
      window: { title: label },
      content: `<select name="group" aria-label="${foundry.utils.escapeHTML(label)}">${groups.map((group, index) =>
        `<option value="${index}">${foundry.utils.escapeHTML(group.name)}</option>`).join("")}</select>`,
      ok: { callback: (event, button) => button.form.elements.group.value },
      rejectClose: false
    });
    if ( groups[picked] ) return this._grantSkillset(groups[picked]);
  }

  /** Core p.90: 2D against the pattern's own thresholds. */
  static async #onReactionRoll() {
    const reaction = this.actor.system.reaction;
    if ( !reaction ) return;
    const roll = await new Roll(NpcActorSheet.#REACT_FORMULA).roll();

    const attack = (reaction.altAttack !== null) ? Math.min(reaction.attack, reaction.altAttack)
      : reaction.attack;
    let outcome = "MGT2.Actor.npc.ReactionNeutral";
    if ( (reaction.flee !== null) && (roll.total <= reaction.flee) ) outcome = "MGT2.Actor.npc.ReactionFlee";
    else if ( (attack !== null) && (roll.total >= attack) ) outcome = "MGT2.Actor.npc.ReactionAttack";

    const gate = reaction.gate ?? reaction.fleeGate;
    const lines = [gate
      ? `${game.i18n.localize(outcome)} — ${game.i18n.localize(`MGT2.Reactions.Gates.${gate}`)}`
      : game.i18n.localize(outcome)];
    // Core p.90's Chaser attacks when the animals outnumber their prey, and otherwise flees on 5-:
    // the group's count against the tokens targeted, so the stored count is the one the gate reads.
    if ( reaction.gate === "outnumbers" ) {
      const count = this.actor.system.group?.count?.value ?? 1;
      const prey = Array.from(game.user?.targets ?? []).filter(token => token.actor !== this.actor).length;
      lines.push(game.i18n.format("MGT2.Actor.npc.ReactionGroup", { count, prey }));
      if ( prey && (count > prey) ) {
        lines[0] = `${game.i18n.localize("MGT2.Actor.npc.ReactionAttack")} — ${game.i18n.localize("MGT2.Actor.npc.ReactionOutnumbers")}`;
      }
    }
    return roll.toMessage({
      author: game.user.id,
      speaker: ChatMessage.getSpeaker({ actor: this.actor }),
      content: await renderRollCard({
        roll,
        rollTypeName: game.i18n.localize("MGT2.Actor.npc.Reaction"),
        rollObjectName: game.i18n.localize(reaction.label),
        lines
      })
    });
  }
}
