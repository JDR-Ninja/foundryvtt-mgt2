# MGT2 — Mongoose Traveller (Unofficial)

[Français](README.fr.md) · [Español](README.es.md) · [Português (Brasil)](README.pt-BR.md)

An unofficial game system for [Foundry Virtual Tabletop](http://foundryvtt.com) supporting Mongoose
Publishing's Traveller — built specially for the French edition translated by
[Modül](https://www.gameontabletop.com/cf3161/traveller-vf.html).

> **Requires Foundry VTT v14** (14.366 minimum).

## What the system does

* **Seven Actor types** — Traveller, NPC, Vehicle, Spacecraft, Robot, World, Stash.
* **Eighteen Item types** — from weapon and armour to cargo lot, passage, ship component and crew
  role.
* **Group Traveller creation**, on a grid of Travellers x terms, interruptible without losing
  anything, and played as the book prints it from qualification to mustering out: pre-career
  education, the draft, Life Events, injury and medical care, anagathics, species laws. Careers,
  educations, shared tables and species are templates the referee writes.
* **Space combat** and **fleet battles**, with a range band for each pair of ships.
* **Trade** — parsed Universal World Profile, derived trade codes, speculative trade, stop traffic,
  hold manifest.
* **Voyages and jump**, with real fuel, the ship mortgage and crew finances.
* **The whole damage chain**, resolved on the defender's side, with first aid, surgery and recovery.
* **Fifty-one optional and variant rules** in one settings screen, sorted by domain, each naming the
  book and page it comes from; those no book settles have a page of their own. A search finds any of
  them, and a filter shows what your table changed. The defaults are the game as printed.
* **One palette, and it belongs to the reader** — four presets, eleven accent colours, light or dark,
  and a colour-blind pair for success and failure. Every text colour measured at 4.5:1 or better.
* **Five compendiums the system writes itself** — what it does with the rules, one journal per
  language; a guide to the system in thirty pages; and the demo, with an annotated document for
  every Actor and Item type except the bounty contract, five Travellers out of the creation loop
  and a Scene.
* **A `?` in the title bar** opens the guide at the window's own page. The guide exists in English
  only for now; the French translation is to come.
* **Four languages** — French, English, Spanish, Brazilian Portuguese.

Release by release detail is in the [changelog](CHANGELOG.en.md).

## What the system deliberately does not do

* **It never schedules time.** A region states its interval and its cost; the referee moves the clock.
  The combat round is the only exception, because Foundry already counts it.
* **It ships no content taken from the books** — no career table, no equipment catalogue, no rules
  text. It ships the structure and the ledgers that run them.

## Screenshots

<!-- English screenshots go in web/screenshots/en/ - see web/screenshots/README.md -->

The Traveller sheet in play mode: skills, careers and the damage track.

![Traveller sheet](https://raw.githubusercontent.com/JDR-Ninja/foundryvtt-mgt2/main/web/screenshots/en/character-sheet.webp)

The inventory: what is carried, what is stowed, a container and what is in it.

![Inventory](https://raw.githubusercontent.com/JDR-Ninja/foundryvtt-mgt2/main/web/screenshots/en/inventory.webp)

The roll window: the formula and the Effect, worked out while you choose.

![Roll window](https://raw.githubusercontent.com/JDR-Ninja/foundryvtt-mgt2/main/web/screenshots/en/roll-prompt.webp)

Group creation: a grid of Travellers x terms, interruptible without losing anything.

![Traveller creation](https://raw.githubusercontent.com/JDR-Ninja/foundryvtt-mgt2/main/web/screenshots/en/chargen.webp)

Space combat: a range band for each pair of ships, and the crew's stations.

![Space combat](https://raw.githubusercontent.com/JDR-Ninja/foundryvtt-mgt2/main/web/screenshots/en/space-combat.webp)

The world sheet: parsed Universal World Profile, derived trade codes.

![World sheet](https://raw.githubusercontent.com/JDR-Ninja/foundryvtt-mgt2/main/web/screenshots/en/world.webp)

The four visual styles side by side on the dark ground: skills, gear on hand, then two containers in storage.

![The four styles side by side](https://raw.githubusercontent.com/JDR-Ninja/foundryvtt-mgt2/main/web/screenshots/motion/styles-grid.webp)

## Licence and status

Unofficial, and unaffiliated with Mongoose Publishing or Modül. Traveller is a trademark of Mongoose
Publishing. See [LICENSE](LICENSE) and [CREDITS.md](CREDITS.md).
