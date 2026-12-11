---
title: "Je vois ma semaine d'un coup d'œil dans le Suivi"
type: feature
ticket: '1'
created: '2026-12-11'
status: built
baseline_revision: 'dfa120abfb4f650d8b1f86ba361b04dbc7553950'
route: full
route_source: auto
risk: medium
review: quick
review_source: pinned
lenses_ran: [adversarial-self-review]
review_loop_iteration: 0
context:
  - _bmad-output/design-system/DESIGN.md
  - _bmad-output/design-system/EXPERIENCE.md
  - _bmad-output/design-system/.working/screens-2.html
  - _bmad-output/arch-daybyday-v2/arch-daybyday-v2.md
  - daybyday-web/src/app/shared/floating-nav/floating-nav.component.ts
  - daybyday-web/src/app/app.routes.ts
  - daybyday-web/src/app/core/services/day-by-day-store.service.ts
  - daybyday-web/src/styles.scss
---

<frozen-after-approval reason="human-owned intent — do not modify unless human renegotiates">

## Intent

**Traces:** E04-REQ-01 à E04-REQ-29 ; INV-1, INV-3, INV-4, INV-6

**Problem:** Le journal par jour (E03) existe mais aucun écran ne le relit : l'utilisateur ne voit pas d'un coup d'œil s'il a suivi ses tâches sur la semaine.

**Approach:** Un écran `/suivi`, troisième destination de la navigation, lit le journal en lecture seule (comptage des entrées non supprimées par date, dans le store) et affiche la semaine lundi→dimanche en cases complète, en partie, pas faite, à venir, avec légende, flèches de période sur 365 jours et suivi du changement de jour de Paris.

**Success signal :** avec un journal seedé sur plusieurs semaines, l'écran montre les bonnes cases, la flèche précédente s'arrête à la semaine de J−365, `daybyday.v2` reste identique à l'octet près.

## Boundaries & Constraints

**Always:** INV-1 (Today inchangé, rien du Suivi dessus) ; INV-3 (calcul local, aucune requête) ; INV-4 (AA mesuré, flèches ≥ 44 px, état jamais par la couleur seule) ; INV-6 (aucun rouge, série, score, pourcentage, moyenne, compteur). Hypothèses de l'epic appliquées telles quelles : pas de tuiles de chiffres, lundi→dimanche, 365 jours, pas de période future, bordure `control-border` pour « pas faite », numéro du jour annoncé mais non affiché, cases non interactives, route `/suivi` chargée à la demande.

**Never:** écrire dans le journal ou changer modèle/stockage (`daybyday.v2`, `daybyday.state` intacts) ; bascule Semaine/Mois et vue Mois (story 4.2, epic-suivi n°2) ; détail ou édition d'un jour, export ; mémoriser la vue ; modifier Today, Backlog, Édition.

## I/O & Edge-Case Matrix

| ID | Scenario | Input / State | Expected Output / Behavior | Error Handling |
|----|----------|--------------|---------------------------|----------------|
| E04-REQ-01, 02 | Navigation | Today, puis Suivi | Trois destinations Today, Backlog, Suivi (`chart-no-axes-column`) ; Today sans case du Suivi | — |
| E04-REQ-03, 04, 05 | Ouverture un vendredi 11/12/2026 | Horloge simulée | Titre « Semaine du 7 au 13 décembre », cases L M M J V S D, flèches « Période précédente » / « Période suivante » | — |
| E04-REQ-06, 07, 08 | Jour 3/3, 1/3, 0/3 cochées | Entrées non supprimées | « complète », « en partie », « pas faite » | — |
| E04-REQ-09 | Jour sans entrée, ou avant le premier usage | Aucune entrée | « pas faite » | — |
| E04-REQ-10 | Élément supprimé depuis ; entrée retirée | Entrée passée non supprimée / `deletedAt` | Comptée / non comptée | — |
| E04-REQ-11 | Cocher puis décocher sur Today | Store réel | Case d'aujourd'hui change sans rechargement | — |
| E04-REQ-12, 13 | Jours postérieurs ; jour courant | Date du jour | « à venir » atténué en tirets sans état ; anneau décalé 2 px + « aujourd'hui » dans le libellé | — |
| E04-REQ-14, 15, 16 | Un jour de chaque état | — | Plein + coche ; rayé + bordure + « ½ » ; vide + bordure ; libellé « lundi 8 décembre : complète » ; légende permanente | — |
| E04-REQ-17, 18, 19 | Journal vide ; styles | — | Sept « pas faite », légende, aucune phrase ; aucun rouge ni statistique | — |
| E04-REQ-20, 21, 22, 23 | Flèches aux bornes | Semaine de J−365 ; semaine courante | ±7 jours ; flèche en butée visible, `aria-disabled`, inerte | Clic sans effet |
| E04-REQ-24 | Minuit de Paris, écran ouvert (y compris dimanche→lundi, bascule d'heure) | Horloge avancée | Repère et « à venir » recalculés ; semaine courante suivie | — |
| E04-REQ-25, 26 | Hors-ligne ; navigation | — | Aucune requête ; `daybyday.v2` identique | — |
| E04-REQ-27, 28, 29 | 360 / 390 / 1200 px, clair/sombre, zoom 200 % | — | Flèches ≥ 44×44, AA, aucun défilement horizontal | — |

</frozen-after-approval>

## Code Map

- `daybyday-web/src/app/core/services/day-by-day-store.service.ts` -- ajouter `dayCounts` (computed en lecture seule : par date, entrées non supprimées {total, done}) ; pour `todayKey`, seulement les entrées d'éléments vivants, comme les lignes de Today (E04-REQ-11). Rien d'autre ne change.
- `daybyday-web/src/app/core/services/paris-date.ts` -- réutiliser `shiftDateKey`, `weekdayOfDateKey`, `daysBetweenKeys` (dates civiles, sans fuseau appareil).
- `daybyday-web/src/app/core/services/suivi.ts` (nouveau) -- fonctions pures : état d'un jour, début de semaine (lundi), bornes, titre, libellé.
- `daybyday-web/src/app/features/suivi/suivi.component.{ts,html,scss}` (nouveau) -- écran, `main.screen` + `.bento`, une tuile `span-all`.
- `daybyday-web/src/app/shared/floating-nav/floating-nav.component.ts` -- `NAV_DESTINATIONS` + Suivi (`ChartNoAxesColumn`).
- `daybyday-web/src/app/app.routes.ts` -- route `suivi` en chargement à la demande.
- `daybyday-web/src/styles.scss` -- jetons `track-partial`, `track-line` (valeurs de DESIGN.md) dans `$light`/`$dark` et `--dbd-track-*`.
- `daybyday-web/scripts/contrast.mjs` -- couples du Suivi.
- `daybyday-web/e2e/` -- `layout.e2e.mjs` (écran Suivi), nouveau `suivi.e2e.mjs`.
- À ne pas toucher : `journal-storage.ts`, `journal-purge.ts`, `item.model.ts`, Today, Backlog.

## Tasks & Acceptance

**Execution:**
- [x] `core/services/suivi.ts` + `suivi.spec.ts` -- calcul pur et tests d'états, bornes, Paris
- [x] `day-by-day-store.service.ts` -- `dayCounts` lecture seule
- [x] `styles.scss`, `scripts/contrast.mjs` -- jetons et couples mesurés
- [x] `features/suivi/*` + `suivi.component.spec.ts` -- écran et tests de composant (états, aria, bornes, changement de jour, lecture seule, aucun rouge/statistique)
- [x] `floating-nav` (+ spec « trois destinations »), `app.routes.ts` -- destination et route
- [x] `e2e/layout.e2e.mjs`, `e2e/suivi.e2e.mjs` -- Suivi à 360/390/1200 clair/sombre, journal seedé sur plusieurs semaines, zoom 200 %

**Acceptance Criteria:**
- E04-REQ-01 à 29 et INV-1, 3, 4, 6 vérifiés comme dans la matrice ci-dessus et la table `Verification` de la story.

## Implementation Notes

Décisions (hypothèses de l'epic appliquées telles quelles, sauf mention) :
1. Pas de tuiles « Jours complets » / « Cases cochées » (E04-REQ-18), contrairement à la maquette.
2. Semaine lundi→dimanche ; la période affichée est ancrée sur une date absolue (`null` = suit la semaine courante), bornée entre la semaine de J−365 et la semaine courante ; ancre recalée si la borne avance.
3. Libellé accessible complet à la demande du créateur : « lundi 8 décembre : complète », « … , aujourd'hui : en partie », « … : à venir » ; l'année s'ajoute (titre et libellés) seulement hors de l'année courante. Le numéro du jour n'est pas affiché.
4. Bordure « pas faite » en `control-border` (3:1) ; `track-line` ajouté comme jeton mais non utilisé (sous 3:1).
5. Jours de la première période plus vieux qu'un an : l'état que le journal contient (la purge les a retirés → « pas faite »).
6. Flèche en butée : `aria-disabled="true"` plutôt que `disabled`, pour garder le focus clavier ; clic inerte.
7. Cases en `role="img"` nommé (dans un `ul`), initiales L M M J V S D masquées aux lecteurs d'écran ; titre de période en `aria-live="polite"`.
8. Largeur de la grille de cases plafonnée à 480 px au-delà du mobile (cases non géantes sur 1200 px).
9. Jour courant : on compte les entrées d'éléments vivants seulement (comme Today) ; jours passés : toute entrée non supprimée (E04-REQ-10).
10. Vérifié : la purge d'un an (E03) garde les entrées datées de J−365 ou après, exactement la borne du Suivi ; une entrée plus vieille que cela n'existe donc plus.
11. Fichiers : `core/services/suivi.ts` (+ spec, 21 tests), `features/suivi/*` (+ spec, 31 tests), `dayCounts` dans le store, jetons `track-*`, `contrast.mjs` (un couple de plus, `ink/track-partial`, et deux lignes d'information sans seuil : rayures et `track-line`), `NAV_DESTINATIONS`, route, `layout.e2e.mjs` (écran Suivi + visite hors-ligne), `suivi.e2e.mjs` (77 contrôles).
12. Limite connue : `track-partial/tile` (rayures) vaut 2,35 (clair) et 2,59 (sombre), sous 3:1 ; les rayures ne portent pas l'état (bordure `primary` 6,29/6,53 et « ½ » 7,69/5,74 le portent), signalé par la ligne d'information du script.

## Plan Change Log

## Review Triage Log

Relecture adverse (auto, lentille `adversarial-self-review`, risque : fuseaux, bornes, volume). Verdicts : 0 high, 0 medium, 1 low, 2 false.

- low — carried to defer : le Karma complet se déconnecte parfois (« DISCONNECTED », pas de message pendant 30 s) dans ce bac à sable, 2 passages sur 4 ; les mêmes specs passent par sous-ensembles (70 + 145) et en passage complet propre (215/215). Cause : tests de parité V1 de la story 3.3 (~6 s chacun) sous machine lente, pas le Suivi. Route : defer (entrée ajoutée à `deferred-work.md`).
- false — « la date vient du fuseau de l'appareil » : le composant ne lit que `store.todayKey` (date de Paris) ; vérifié par `suivi.spec.ts` (instants avant/après minuit de Paris, deux bascules d'heure) et par l'e2e avec un appareil à Los Angeles, Auckland et Paris au même instant (semaine du 7 pour les trois).
- false — « la borne d'un an décale d'un jour (année bissextile, J−365 un lundi ou un dimanche) » : couvert par des tests à ces trois cas ; la borne avance avec la date et ramène la vue (test « la semaine du 8 sort de l'historique »).
- Volume : un passage O(n) sur le journal par changement (`dayCounts`), 7 sorties par semaine ; test sur 365 jours × 20 entrées (semaines remontées, états exacts, moins de 5 s) ; aucun correctif.

## Design Notes

Cases : carré arrondi 12 px, bordure 2 px. Complète = `primary` + `check` ; en partie = rayures 135° `track-partial` sous bordure `primary` + « ½ » ; pas faite = vide, bordure `control-border` ; à venir = opacité .35, bordure en tirets ; aujourd'hui = `outline: 2px solid primary; outline-offset: 2px`. Grille 7 colonnes, écart 8 px (6 px sous 380 px, container query). Aucun transition ni animation.

## Verification

**Commands:**
- `cd daybyday-web && npx ng build` -- expected: build prod sans erreur
- `cd daybyday-web && npx ng test --watch=false --browsers=ChromeHeadlessNoSandbox` -- expected: tous verts
- `cd daybyday-web && npm run test:contrast` -- expected: ALL PASS
- `cd daybyday-web && NODE_PATH=/opt/node22/lib/node_modules node e2e/{layout,theme,encouragement,celebration,migration,day-change,suivi}.e2e.mjs` -- expected: ALL PASS
