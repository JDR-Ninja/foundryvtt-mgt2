# MGT2 — Mongoose Traveller (non officiel)

[English](README.en.md) · [Español](README.es.md) · [Português (Brasil)](README.pt-BR.md)

Un système de jeu non officiel pour [Foundry Virtual Tabletop](http://foundryvtt.com), destiné à
Traveller de Mongoose Publishing — et développé spécialement pour la version française traduite par
[Modül](https://www.gameontabletop.com/cf3161/traveller-vf.html).

> **Nécessite Foundry VTT v14** (14.366 minimum).

## Ce que le système fait

* **Sept types d'Acteur** — Voyageur, PNJ, Véhicule, Vaisseau, Robot, Monde, Réserve.
* **Dix-huit types d'Objet** — de l'arme et l'armure au lot de fret, au passage, au composant de
  vaisseau et au poste d'équipage.
* **Création de Voyageurs en groupe**, dans une grille Voyageurs × périodes, interruptible sans rien
  perdre, et jouée comme le livre l'imprime, de la qualification à la fin de carrière : éducation
  pré-carrière, conscription, Événements de la vie, blessures et soins, anagathiques, lois des
  espèces. Les carrières, les éducations, les tables communes et les espèces sont des modèles que
  l'arbitre écrit lui-même.
* **Combat spatial** et **batailles entre flottes**, avec une zone de portée par paire de vaisseaux.
* **Commerce** — Profil Universel de Monde analysé, codes commerciaux dérivés, commerce spéculatif,
  trafic d'escale, manifeste de soute.
* **Voyage et saut**, avec le carburant réel, l'hypothèque du vaisseau et les finances de l'équipage.
* **Chaîne de dégâts complète**, résolue côté défenseur, avec premiers soins, chirurgie et
  récupération.
* **Cinquante et une règles optionnelles et variantes** dans un seul écran de paramètres, rangées
  par domaine, chacune indiquant l'ouvrage et la page dont elle vient ; celles qu'aucun ouvrage ne
  tranche ont leur propre page. Une recherche les retrouve toutes, et un filtre montre ce que votre
  table a modifié. Par défaut, c'est le jeu tel qu'il est imprimé.
* **Une seule palette, et elle appartient au lecteur** — quatre préréglages, onze couleurs d'accent,
  clair ou sombre, et une paire réussite/échec adaptée au daltonisme. Chaque couleur de texte mesurée
  à 4,5:1 ou mieux.
* **Cinq compendiums que le système écrit lui-même** — ce qu'il fait des règles, un journal par
  langue ; un guide du système en trente pages ; et la démonstration, avec un document annoté pour
  chaque type d'Acteur et d'Objet sauf le contrat de prime, cinq Voyageurs sortis de la création et
  une Scène.
* **Un `?` dans la barre de titre** ouvre le guide à la page de la fenêtre. Le guide n'existe qu'en
  anglais pour l'instant ; la traduction française est à venir.
* **Quatre langues** — français, anglais, espagnol, portugais (Brésil).

Le détail version par version est dans le [changelog](CHANGELOG.fr.md).

## Ce que le système ne fait pas, exprès

* **Il ne planifie jamais le temps.** Une région annonce son intervalle et son coût ; c'est l'arbitre
  qui fait avancer l'horloge. Le round de combat est la seule exception, parce que Foundry le compte
  déjà.
* **Il ne livre aucun contenu tiré des livres** — aucune table de carrière, aucun catalogue
  d'équipement, aucun texte de règles. Il livre la structure et les registres qui les font tourner.

## Captures

<!-- Les captures françaises se placent dans web/screenshots/fr/ — voir web/screenshots/README.md -->

La feuille de Voyageur en mode jeu : compétences, carrières et piste de dégâts.

![Feuille de Voyageur](https://raw.githubusercontent.com/JDR-Ninja/foundryvtt-mgt2/main/web/screenshots/fr/character-sheet.webp)

L'inventaire : ce qui est porté, ce qui est rangé, un conteneur et son contenu.

![Inventaire](https://raw.githubusercontent.com/JDR-Ninja/foundryvtt-mgt2/main/web/screenshots/fr/inventory.webp)

La fenêtre de jet : la formule et l'Effet, calculés pendant qu'on choisit.

![Fenêtre de jet](https://raw.githubusercontent.com/JDR-Ninja/foundryvtt-mgt2/main/web/screenshots/fr/roll-prompt.webp)

La création en groupe : une grille de Voyageurs × périodes, interruptible sans rien perdre.

![Création de Voyageurs](https://raw.githubusercontent.com/JDR-Ninja/foundryvtt-mgt2/main/web/screenshots/fr/chargen.webp)

Le combat spatial : une zone de portée par paire de vaisseaux, et les postes de l'équipage.

![Combat spatial](https://raw.githubusercontent.com/JDR-Ninja/foundryvtt-mgt2/main/web/screenshots/fr/space-combat.webp)

La fiche de monde : Profil Universel analysé, codes commerciaux dérivés.

![Fiche de monde](https://raw.githubusercontent.com/JDR-Ninja/foundryvtt-mgt2/main/web/screenshots/fr/world.webp)

Les quatre styles visuels côte à côte sur fond sombre : compétences, équipement porté, puis deux conteneurs dans le rangement.

![Les quatre styles côte à côte](https://raw.githubusercontent.com/JDR-Ninja/foundryvtt-mgt2/main/web/screenshots/motion/styles-grid.webp)

## Licence et statut

Non officiel, et sans lien avec Mongoose Publishing ni avec Modül. Traveller est une marque de
Mongoose Publishing. Voir [LICENSE](LICENSE) et [CREDITS.md](CREDITS.md).
