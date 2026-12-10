---
title: 'Today, Backlog et Édition en tuiles avec navigation flottante'
type: feature
ticket: story-today-backlog-et-edition-en-tuiles-avec-navigation-flottante
created: '2026-12-10'
status: built
baseline_revision: '1e6f78fb25413c2df0ba71cb106fa841853360ac'
route: full
route_source: auto
risk: medium
review: quick
review_source: pinned
lenses_ran: []
review_loop_iteration: 0
context: [_bmad-output/design-system/DESIGN.md, _bmad-output/design-system/EXPERIENCE.md, _bmad-output/design-system/.working/screens-2.html, _bmad-output/design-system/.working/color-themes-1.html, daybyday-web/src/styles.scss]
---

<frozen-after-approval reason="human-owned intent — do not modify unless human renegotiates">

## Intent

**Traces:** E01-REQ-06, E01-REQ-07, E01-REQ-08, E01-REQ-09, E01-REQ-10, E01-REQ-10a, E01-REQ-11, INV-2, INV-3, INV-4

**Problem:** Today, Backlog, Édition et « Depuis le backlog » ont encore la disposition V1 (listes à plat, boutons Material), sans tuiles, sans grille ni navigation entre Today et Backlog.

**Approach:** Une grille bento (2 colonnes jusqu'à 599 px, 4 colonnes dès 600 px, contenu <= 960 px) alimentée par des classes globales de tuiles, une pilule de navigation flottante pilotée par une liste de destinations, et les quatre écrans réécrits en tuiles avec les mêmes actions du store qu'avant.

## Boundaries & Constraints

**Always:** INV-2 (ordre du plus ancien au plus récent, aucun tri ni réordonnancement, filtres et recherche ne changent pas l'ordre). INV-3 (tout fonctionne hors-ligne). INV-4 (AA, cibles >= 44 px, 0 débordement horizontal à 360, 390 et 1200 px). Tuiles rayon 24 px, écart 12 px, pas d'ombre sauf la navigation, rouge seulement pour la suppression destructive confirmée. Marge basse 96 px + `env(safe-area-inset-bottom)`.

**Never:** Changer le modèle de données, les clés de stockage ou le store (comportement V1). Destination Suivi, encouragements, journal, synchronisation, rappels. Ajouter un tri ou un ordre.

## I/O & Edge-Case Matrix

| ID | Scenario | Input / State | Expected Output / Behavior | Error Handling |
|----|----------|--------------|---------------------------|----------------|
| E01-REQ-06 | Today avec 5 éléments | 5 entrées, 0 cochée | Héros (date, « Aujourd'hui », anneau 0/5), tuile liste, deux tuiles d'action | Today vide : « Rien de prévu aujourd'hui. », anneau 0/0 |
| E01-REQ-07 | Recherche « den » | Backlog de 3 éléments | Liste filtrée, ordre inchangé ; filtre Tâches/Habitudes sans effet sur les données | Aucun résultat : « Aucun résultat. » ; backlog vide : message dédié |
| E01-REQ-08 | Édition d'une Habit | Aucun jour choisi | 7 pastilles 48 px, Enregistrer désactivé ; 4+3 sous 380 px de conteneur | Nom vide : Enregistrer désactivé |
| E01-REQ-09 | Défilement en bas | Liste longue | Dernier élément au-dessus de la pilule | — |
| E01-REQ-10 / 10a | 360, 390, 1200 px, clair et sombre | 4 écrans | 0 cible < 44 px, 0 débordement, 4 colonnes dès 600 px | Échec du script Playwright |
| E01-REQ-11 | Parcours V1 | Ajouter, cocher, retirer, supprimer (confirmation), ajouter depuis le backlog, hors-ligne | Mêmes résultats qu'en V1 | — |

</frozen-after-approval>

## Code Map

- `daybyday-web/src/styles.scss` -- tokens (`$light`/`$dark`, lus par `scripts/contrast.mjs`, ne pas casser leur forme) ; y brancher le nouveau partiel de composants.
- `daybyday-web/src/app/app.component.*` -- `router-outlet` seul ; y ajouter la navigation.
- `daybyday-web/src/app/features/{today,backlog,backlog/item-edit,today/add}` -- les 4 écrans à réécrire (mêmes appels `DayByDayStoreService`).
- `daybyday-web/src/app/shared/day-picker` -- pastilles 48 px, container query.
- `daybyday-web/src/app/features/settings/settings.component.scss` -- seulement la marge basse (la navigation reste visible).
- `daybyday-web/src/index.html` -- `viewport-fit=cover` pour `env(safe-area-inset-bottom)`.
- `daybyday-web/src/app/core/services/day-by-day-store.service.ts` -- ne pas toucher.
- `daybyday-web/e2e/theme.e2e.mjs` -- existant ; il clique le lien « Réglages » et saisit dans le champ de Today : à garder vert.

## Tasks & Acceptance

**Execution:**
- [x] `daybyday-web/src/_bento.scss` + `styles.scss` -- classes globales : écran (max 960, marge basse 96 px), grille 2/4 colonnes, tuile, héros, action, bouton-icône 44, recherche pilule, pastilles, bouton principal 52, focus.
- [x] `daybyday-web/src/app/shared/floating-nav/*` + `app.component.*` -- pilule pilotée par une liste de destinations (Today, Backlog), actif = fond doux + libellé, `aria-label` partout.
- [x] `today.component.*` -- héros avec anneau, composeur en ligne ouvert par la tuile « Nouvelle tâche », tuile liste (cases natives 44 px), tuile « Depuis le backlog » avec compteur.
- [x] `backlog.component.*` -- en-tête + « + » rond 52 px, recherche, filtres, tuile liste, suppression avec la confirmation V1.
- [x] `item-edit.component.*`, `day-picker.component.*` -- bascule Tâche/Habitude, champ nom, pastilles 48 px, Enregistrer 52 px.
- [x] `today-add.component.*` -- aligné sur la charte.
- [x] Specs des composants modifiés ; `e2e/layout.e2e.mjs` -- mesures 360/390/1200, clair/sombre, parcours V1, hors-ligne, captures.

**Acceptance Criteria:**
- E01-REQ-06: WHEN Today s'ouvre avec n éléments, the app shall afficher le héros (date, titre, anneau c/n), la tuile liste et deux tuiles d'action.
- E01-REQ-07: WHEN l'utilisateur saisit une recherche ou un filtre, the app shall réduire la liste sans modifier l'ordre ni les données.
- E01-REQ-08: WHILE une Habit n'a aucun jour, the app shall désactiver « Enregistrer ».
- E01-REQ-09: The app shall afficher une pilule flottante (Today, Backlog) et garder 96 px de marge basse.
- E01-REQ-10: The app shall n'avoir aucune cible < 44 × 44 px et aucun débordement horizontal à 360, 390 et 1200 px.
- E01-REQ-10a: WHEN la largeur atteint 600 px, the app shall passer à quatre colonnes, contenu <= 960 px.
- E01-REQ-11: The app shall conserver les résultats V1 des actions ajouter, cocher, retirer, supprimer, ajouter depuis le backlog, hors-ligne compris.

## Implementation Notes

- Fichiers : `src/_bento.scss` (grille, tuiles, boutons, recherche, bascule), `shared/floating-nav` (pilule, `NAV_DESTINATIONS`), les 4 écrans réécrits sans Material (sauf Réglages, inchangé hors marge basse), `day-picker` (48 px, container query), `app.config.ts` (retour en haut à chaque navigation), `index.html` (`viewport-fit=cover`).
- Cases de Today : vraies `input[type=checkbox]` de 44 px nommées par la tâche ; pastilles de jours nommées (« lundi »...). Libellés V1 « Task/Habit » devenus « Tâche/Habitude ».
- Vérifié : build prod, 26 tests unitaires, `test:contrast` (14 couples), `e2e/layout.e2e.mjs` (139 contrôles : 0 cible < 44 px, 0 débordement, 4 colonnes à 1200 px, dernier élément au-dessus de la pilule, parcours V1 et hors-ligne), `e2e/theme.e2e.mjs`.
- Revue : pas de sous-agent ; relecture du diff et comparaison des captures 390 px (clair, sombre) à la maquette faites en ligne.
- Reste : feuille basse de suppression (confirmation native conservée), sous-titre « Journée terminée. », Réglages hors grille bento.

## Plan Change Log

## Review Triage Log

## Design Notes

- Décisions sans humain : la suppression garde `confirm()` natif (comportement V1) plutôt que la feuille basse ; la tuile « Nouvelle tâche » ouvre le composeur en ligne (Entrée ajoute et reste ouvert, Échap ferme) ; filtres Tâches/Habitudes exclusifs, un second appui revient à « tout » ; le compteur de « Depuis le backlog » compte les éléments encore ajoutables ; pas de sous-titre « Journée terminée. » (hors périmètre) ; la navigation reste visible sur tous les écrans, Réglages compris, avec aucune destination active hors Today/Backlog ; l'icône `settings` reste en haut à droite de Today.
- Disposition >= 600 px : héros colonnes 1-2 avec les deux tuiles d'action en colonnes 3 et 4 de la même rangée, liste colonnes 1-2 dessous ; Backlog et « Depuis le backlog » : liste sur 4 colonnes ; formulaire d'édition borné à 640 px.
- Destinations de la navigation : tableau `{path, label, icon}` ; en ajouter une suffit à l'afficher.

## Verification

**Commands:**
- `cd daybyday-web && npx ng build` -- expected: build de production sans erreur.
- `cd daybyday-web && npx ng test --watch=false --browsers=ChromeHeadlessNoSandbox` -- expected: tests verts.
- `cd daybyday-web && npm run test:contrast` -- expected: ALL PASS.
- `cd daybyday-web && NODE_PATH=/opt/node22/lib/node_modules node e2e/layout.e2e.mjs` -- expected: tous les contrôles OK.
- `cd daybyday-web && NODE_PATH=/opt/node22/lib/node_modules node e2e/theme.e2e.mjs` -- expected: ALL PASS.
