# MGT2 — Mongoose Traveller for Foundry VTT

![A skill check, from the sheet to the chat log](https://raw.githubusercontent.com/JDR-Ninja/foundryvtt-mgt2/main/web/screenshots/motion/hero.webp)

> **An unofficial system.** Not made by, endorsed by or affiliated with Mongoose Publishing.

**Mongoose Publishing's Traveller run as a campaign, not as a character sheet.** The damage chain,
group character creation, space combat, fleet battles, trade, jump travel and the ship's ledger —
one system, four languages, four looks.

**7** Actor types · **18** Item types · **51** optional rules · **4** languages · **4** visual styles · **0** pages copied from the books

**Requires Foundry VTT v14** (14.366 minimum) — [install it in one line](#install).

| | | |
|---|---|---|
| 🇫🇷 | **Français** | [README.fr.md](https://github.com/JDR-Ninja/foundryvtt-mgt2/blob/main/README.fr.md) |
| 🇬🇧 | **English** | [README.en.md](https://github.com/JDR-Ninja/foundryvtt-mgt2/blob/main/README.en.md) |
| 🇪🇸 | **Español** | [README.es.md](https://github.com/JDR-Ninja/foundryvtt-mgt2/blob/main/README.es.md) |
| 🇧🇷 | **Português (Brasil)** | [README.pt-BR.md](https://github.com/JDR-Ninja/foundryvtt-mgt2/blob/main/README.pt-BR.md) |

**Changelog** —
[Français](https://github.com/JDR-Ninja/foundryvtt-mgt2/blob/main/CHANGELOG.fr.md) ·
[English](https://github.com/JDR-Ninja/foundryvtt-mgt2/blob/main/CHANGELOG.en.md) ·
[Español](https://github.com/JDR-Ninja/foundryvtt-mgt2/blob/main/CHANGELOG.es.md) ·
[Português](https://github.com/JDR-Ninja/foundryvtt-mgt2/blob/main/CHANGELOG.pt-BR.md)

<!-- Absolute URLs on purpose: system.json points Foundry at the RAW file, where a relative link is
     dead. GitHub resolves these too, so one form works in both places. -->

---

## Four looks, one accent

![The same sheet in the four styles](https://raw.githubusercontent.com/JDR-Ninja/foundryvtt-mgt2/main/web/screenshots/motion/styles.webp)

Pick a style, pick an accent, and every window, card and gauge follows. Each player chooses their
own; nobody's choice changes anybody else's screen.

| | |
|:---:|:---:|
| ![Vellum](https://raw.githubusercontent.com/JDR-Ninja/foundryvtt-mgt2/main/web/screenshots/styles/style-vellum.webp) | ![Palimpsest](https://raw.githubusercontent.com/JDR-Ninja/foundryvtt-mgt2/main/web/screenshots/styles/style-palimpsest.webp) |
| **Vellum** — the printed dossier: flat, ruled, quiet. | **Palimpsest** — hard offset plates and cut corners; nothing is drawn once. |
| ![Keel](https://raw.githubusercontent.com/JDR-Ninja/foundryvtt-mgt2/main/web/screenshots/styles/style-keel.webp) | ![Aurora](https://raw.githubusercontent.com/JDR-Ninja/foundryvtt-mgt2/main/web/screenshots/styles/style-aurora.webp) |
| **Keel** — raised keys and sunk wells, lit from above. | **Aurora** — frosted glass over a slow glow of the accent. |

![The four styles side by side on the dark ground: skills, gear on hand, then two containers in storage](https://raw.githubusercontent.com/JDR-Ninja/foundryvtt-mgt2/main/web/screenshots/motion/styles-grid.webp)

* **One accent recolours everything.** Four palette presets, eleven accents, light, dark or
  follow-the-system — and every text token clears 4.5:1 contrast in all of them.
* **Motion you can switch off.** A switch of its own, and the operating system's reduced-motion
  request is honoured without asking.
* **Aurora steps down by itself** on a client set to low performance: the glass turns opaque and the
  loops stop.

---

## Watch it run

**The referee asks the whole crew.**

![A roll request and the answers coming in](https://raw.githubusercontent.com/JDR-Ninja/foundryvtt-mgt2/main/web/screenshots/motion/request.webp)

One demand — skill, characteristic, difficulty, a named DM, and who it goes to. Every Traveller
answers from their own screen and the card keeps the tally.

**The hit lands, and the sheet follows.**

![Damage offered, chosen and applied](https://raw.githubusercontent.com/JDR-Ninja/foundryvtt-mgt2/main/web/screenshots/motion/damage.webp)

An attack offers its damage in three readings. Whoever was hit picks one; armour, traits and scale
are taken off, Endurance drops, its DM follows it, and encumbrance follows that.

**Round one, at Medium range.**

![A turret fires in space combat](https://raw.githubusercontent.com/JDR-Ninja/foundryvtt-mgt2/main/web/screenshots/motion/space.webp)

A range band for every pair of ships, the thrust the pilot has to spend, and a station for every
crew member with the duty it is standing.

**Six Travellers, five terms, one career that went wrong.**

![A term of group character creation](https://raw.githubusercontent.com/JDR-Ninja/foundryvtt-mgt2/main/web/screenshots/motion/chargen.webp)

Creation is a grid of Travellers by terms, played as the book prints it, and interruptible: close
it, play a session, come back.

**Buy low at Kessari.**

![Speculative trade and the hold manifest](https://raw.githubusercontent.com/JDR-Ninja/foundryvtt-mgt2/main/web/screenshots/motion/trade.webp)

The world's profile is parsed, its trade codes derived, the goods on offer rolled — and the lot
bought is in the hold manifest before the window closes.

<details>
<summary><b>Six stills from one session</b> — the same fight, frame by frame</summary>

<br>

**Round one, at Medium range.**

![Space combat over Kessari](https://raw.githubusercontent.com/JDR-Ninja/foundryvtt-mgt2/main/web/screenshots/session/session-space.webp)

The screen carries a range band for every pair of ships, the thrust the pilot has to spend, the
initiative the side's Tactics check bought, and each crewed station with the combat duty it is
standing. In the log: the dorsal turret's hit, the damage it offers in three readings, and the
corsair's answer going wide.

**The boarding party is aboard.**

![The pilot's sheet during a boarding action](https://raw.githubusercontent.com/JDR-Ninja/foundryvtt-mgt2/main/web/screenshots/session/session-deck.webp)

The snub pistol's damage was applied by the player who took it, from the card, against the armour
she was actually wearing. Endurance is down five, the Endurance DM followed it, encumbrance
followed that — and the recovery strip is already offering first aid, surgery, medical care and the
day's rest.

**The referee asks the whole crew.**

![A roll request and the answers coming in](https://raw.githubusercontent.com/JDR-Ninja/foundryvtt-mgt2/main/web/screenshots/session/session-request.webp)

One demand — skill, characteristic, difficulty, a named DM, and who it goes to. Every Traveller
answers from their own screen; the card keeps the tally, and each answer carries a strip back to
the demand that produced it.

**Twenty-two skills, two careers, and a programme five weeks into its eight.**

![The Traveller sheet](https://raw.githubusercontent.com/JDR-Ninja/foundryvtt-mgt2/main/web/screenshots/session/session-sheet.webp)

The training strip names the level it is buying, the weeks logged against it and the button that
grants it. On the left, what the boarding action left behind: Endurance at 3 of 8, the Endurance DM
that follows it, and the carrying limit that follows that.

**Four containers, and a locker ashore that is an Actor of its own.**

![The inventory and a Stash](https://raw.githubusercontent.com/JDR-Ninja/foundryvtt-mgt2/main/web/screenshots/session/session-inventory.webp)

Every row names the container it is in. Beside it, a Stash: a bonded locker at the highport, with
its own weight, its own value, a lock, and a row per player saying who may open it. The pilot owns
it, the astrogator may read it, nobody else sees the sheet at all.

**Six Travellers, five terms, one career that went wrong.**

![Group character creation](https://raw.githubusercontent.com/JDR-Ninja/foundryvtt-mgt2/main/web/screenshots/session/session-chargen.webp)

Creation runs as a grid of Travellers by terms, and it is interruptible: close it, play a session,
come back. Each cell carries the career, the assignment and whether survival was passed — and where
it was not, the ejection and the note that says why. The strip underneath is the term itself, ten
steps in the order the book prints them.

</details>

---

## Everything it runs

| At the table | The Travellers | The ship | The world |
|---|---|---|---|
| Roll requests | Seven Actor types | Space combat | 51 optional rules |
| Task chains | Eighteen Item types | Fleet battles | Four languages |
| The whole damage chain | Group character creation | Voyages and jump | Five compendiums |
| Play mode and edit mode | Training, ageing, mustering out | Trade and the hold | Four styles, one accent |

<details>
<summary><b>At the table</b> — requests, chains, damage, play mode</summary>

* **Roll requests.** The referee composes one demand and sends it to the whole roster. Each player
  answers from their own screen, the card counts who is in, who declined and what they scored.
* **Task chains.** A check can be offered into the next one. The receiving card names its sources
  and carries their total, so a chain is auditable without storing a chain anywhere.
* **The whole damage chain, resolved on the defender's side.** An attack offers damage in three
  readings; whoever was hit picks one, and armour, traits, scale, the damage track, the DMs that
  fall out of it and the recovery options all follow from there.
* **Play mode and edit mode**, per sheet, so a sheet in play shows what a player needs and nothing
  they can break.

</details>

<details>
<summary><b>The Travellers</b> — seven Actors, eighteen Items, creation as the book prints it</summary>

* **Seven Actor types** — Traveller, NPC, Vehicle, Spacecraft, Robot, World, Stash.
* **Eighteen Item types** — weapon, armour, ammunition, computer, drug, cargo lot, passage, ship
  component, crew role, contract, contact, disease, species, career and more.
* **Group character creation**, on a grid of Travellers × terms, interruptible without losing
  anything, and played as the book prints it from qualification to mustering out: pre-career
  education, the draft, Life Events, injury and medical care, anagathics, species laws. Careers,
  educations, shared tables and species are templates the referee writes.
* **Training, ageing, benefits and mustering out**, on one log per Traveller.

</details>

<details>
<summary><b>The ship</b> — combat, fleets, jump, trade</summary>

* **Space combat** with a range band for each pair of ships, thrust allocated by the pilot, and a
  station for every crew member.
* **Fleet battles**, for the day the two ships become two squadrons.
* **Voyages and jump**, with real fuel, the ship's mortgage and the crew's finances.
* **Trade** — parsed Universal World Profile, derived trade codes, speculative trade, stop traffic
  and the hold manifest.

</details>

<details>
<summary><b>The world</b> — optional rules, languages, compendiums, the guide</summary>

* **Fifty-one optional and variant rules** in one settings screen, sorted by domain — psionics,
  wealth, radiation, encumbrance, starvation, vacuum, the jump procedure, fleet battles and design
  validation among them. Each names the book and page it comes from; those no book settles have a
  page of their own, and a search and a changed-only filter find any of them. The defaults are the
  game as printed.
* **Four languages** — French, English, Spanish and Brazilian Portuguese, for the interface and the
  rules journal; the guide and the demo are in English.
* **Five compendiums it writes itself** — what the system does with the rules, one journal per
  language; a guide to the system in thirty pages; and the demo, with an annotated document for
  every Actor and Item type except the bounty contract, five Travellers out of the creation loop
  and a Scene. A worked example, not a starter world: every figure in it is invented.
* **A `?` in the title bar** opens the guide at the window's own page. The guide exists in English
  only for now; the French translation is to come.

</details>

## What it deliberately does not do

* **It never schedules time.** A region states its interval and its cost; the referee moves the
  clock. The combat round is the only exception, because Foundry already counts it.
* **It ships no content taken from the books** — no career table, no equipment catalogue, no rules
  text. It ships the structure and the ledgers that run them.

---

## Install

In Foundry, open **Game Systems → Install System** and paste this manifest URL:

```
https://github.com/JDR-Ninja/foundryvtt-mgt2/releases/latest/download/system.json
```

Then create a world on the **MGT2** system. Nothing else is required.

## Every screen, in your language

Each language's README carries six more screenshots of its own — the Traveller sheet, the
inventory, the roll window, group creation, space combat and the world sheet — taken in that
language, so you can see the system in the one your table plays in:
[Français](https://github.com/JDR-Ninja/foundryvtt-mgt2/blob/main/README.fr.md) ·
[English](https://github.com/JDR-Ninja/foundryvtt-mgt2/blob/main/README.en.md) ·
[Español](https://github.com/JDR-Ninja/foundryvtt-mgt2/blob/main/README.es.md) ·
[Português (Brasil)](https://github.com/JDR-Ninja/foundryvtt-mgt2/blob/main/README.pt-BR.md).

## Credits and licence

Built for Mongoose Publishing's Traveller, and specially for the French edition translated by
[Modül](https://www.gameontabletop.com/cf3161/traveller-vf.html). Traveller is a trademark of
Mongoose Publishing; this system is unofficial and unaffiliated. See [LICENSE](https://github.com/JDR-Ninja/foundryvtt-mgt2/blob/main/LICENSE)
and [CREDITS.md](https://github.com/JDR-Ninja/foundryvtt-mgt2/blob/main/CREDITS.md).
