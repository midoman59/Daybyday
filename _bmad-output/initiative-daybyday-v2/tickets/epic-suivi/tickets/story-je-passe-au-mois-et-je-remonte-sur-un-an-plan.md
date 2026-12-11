---
title: 'Je passe au mois et je remonte sur un an'
type: feature
ticket: '2'
created: '2026-12-11'
status: built
baseline_revision: 'c061db87e3ba5b8a09d100b917ea6d4fecb1ead8'
route: full
route_source: auto
risk: low
review: quick
review_source: pinned
lenses_ran: [adversarial-self-review]
review_loop_iteration: 0
context:
  - _bmad-output/design-system/DESIGN.md
  - _bmad-output/design-system/EXPERIENCE.md
  - _bmad-output/design-system/.working/screens-2.html
  - daybyday-web/src/app/core/services/paris-date.ts
  - daybyday-web/src/app/core/services/suivi.ts
  - daybyday-web/src/app/features/suivi/suivi.component.ts
---

<frozen-after-approval reason="human-owned intent — do not modify unless human renegotiates">

## Intent

**Traces:** E04-REQ-30 à E04-REQ-38 ; INV-4, INV-6

**Problem:** L'écran Suivi (story 4.1) ne montre que la semaine ; l'utilisateur ne voit pas son mois d'un coup d'œil.

**Approach:** Une bascule Semaine / Mois (même style que Tâche / Habitude) ; la vue Mois réutilise le calcul d'états, les cases, les libellés et la légende de la vue Semaine, aligne le 1er du mois sous son jour (lundi en tête) et borne la navigation entre le mois de J−365 et le mois courant.

**Success signal :** en Mois, décembre 2026 montre 31 cases dont le 1er sous « M », les mêmes états qu'en Semaine, la flèche précédente s'arrête à décembre 2025, `daybyday.v2` reste identique à l'octet près.

## Boundaries & Constraints

**Always:** INV-4 (AA mesuré, segments et flèches ≥ 44 px, état jamais par la couleur seule) ; INV-6 (aucun rouge, série, score, pourcentage). Hypothèses de l'epic telles quelles : changer de vue ramène à la période courante, vue non mémorisée (ouverture toujours sur Semaine), premier jour sous son jour de la semaine, pas de futur, pas au-delà du mois contenant J−365.

**Never:** modifier la vue Semaine, ses états, libellés, bornes ; écrire dans le journal ; numéro de jour visible, tuiles de chiffres, mémoriser la vue, détail d'un jour.

## I/O & Edge-Case Matrix

| ID | Scenario | Input / State | Expected Output / Behavior | Error Handling |
|----|----------|--------------|---------------------------|----------------|
| E04-REQ-30, 38 | Bascule à 360/390/1200 px | Écran Suivi | « Semaine » / « Mois », segment actif `aria-pressed="true"`, segments ≥ 44 × 44 px | — |
| E04-REQ-31 | Vendredi 11/12/2026, Mois | Horloge simulée | « Décembre 2026 », 31 cases, le 1er sous « M » | — |
| E04-REQ-31 | Mois de 28, 29, 30, 31 jours ; 1er un lundi, un dimanche | Février 2026/2028, avril, décembre, juin, mars 2026 | Bon nombre de cases, bonne colonne de départ, jusqu'à six lignes | — |
| E04-REQ-32 | Naviguer, changer de vue, dans les deux sens | — | Période courante de la nouvelle vue ; rien mémorisé | — |
| E04-REQ-33 | Flèches en Mois | — | Mois précédent / suivant, titre mis à jour, passage d'année | — |
| E04-REQ-34, 35 | Bornes | J−365 un 1er, un 31, un jour quelconque ; mois courant | Dernier mois affiché = celui de J−365 ; flèches en butée visibles, `aria-disabled`, inertes | Clic sans effet |
| E04-REQ-36 | Même journal, Semaine puis Mois | — | Mêmes états, formes, libellés, légende | — |
| E04-REQ-37 | Minuit de Paris en Mois, dernier jour du mois | Horloge avancée | Repère déplacé ; le mois courant suit la date ; un mois passé reste affiché | — |

</frozen-after-approval>

## Code Map

- `daybyday-web/src/app/core/services/suivi.ts` -- ajout `monthStartOf`, `shiftMonth`, `oldestMonthStart`, `clampMonthStart`, `monthTitle`, `daysInMonth`, `monthOffset`, `monthCells` (purs, dates civiles de Paris).
- `daybyday-web/src/app/features/suivi/suivi.component.{ts,html}` -- signal `view`, ancres `viewedWeek` / `viewedMonth` (`null` = période courante), `setView`, flèches par vue ; `.pill-group` existant (`_bento.scss`) réutilisé tel quel ; première case en `grid-column-start`.
- Inchangés : `day-by-day-store.service.ts` (`dayCounts`), `paris-date.ts`, journal, Today, Backlog, jetons, `contrast.mjs` (`primary-soft` de la bascule déjà mesuré).

## Tasks & Acceptance

**Execution:**
- [x] `core/services/suivi.ts` + `suivi.spec.ts` -- calcul du mois, bornes, titres
- [x] `features/suivi/*` + spec -- bascule, vue Mois, bornes, changement de jour (24 tests au total avec le calcul : 52 → 76 sur Suivi)
- [x] `e2e/suivi.e2e.mjs` (77 → 134 contrôles), `e2e/layout.e2e.mjs` (Suivi Mois à 360/390/1200 clair/sombre, hors-ligne)

**Acceptance Criteria:** E04-REQ-30 à 38 comme dans la matrice et la table `Verification` de la story.

## Implementation Notes

Décisions :
1. **Numéro du jour dans la vue Mois : non affiché.** `DESIGN.md` (Cases du Suivi) décrit des cases à glyphes sans chiffre, la maquette `screens-2.html` (`perMonth`) n'en met pas et le numéro reste dans le libellé accessible (« mardi 8 décembre : en partie ») ; un chiffre sur plein, rayé et tirets demanderait de nouveaux couples de contraste et dépasse DESIGN. Le repère d'aujourd'hui (anneau) et la grille alignée sous L M M J V S D situent le jour. Si le créateur ou Sally veulent un petit numéro, c'est une décision de design à prendre.
2. Hypothèses de l'epic appliquées telles quelles : changer de vue réinitialise la période (les deux ancres) ; recliquer le segment actif ne fait rien ; la vue n'est jamais stockée (aucune clé `localStorage`, vérifié en e2e).
3. Titre « Décembre 2026 » (maquette), année toujours donnée.
4. Alignement par `grid-column-start` sur la première case (pas de cases vides dans le DOM, lecteurs d'écran sans bruit).
5. Premier mois affiché : jours plus vieux qu'un an « pas faite » (journal purgé, comme en Semaine).
6. Segments : `.pill-group` de l'édition (Tâche / Habitude) = « même style » demandé par DESIGN ; 44 px, coche et contour 2 px pour le segment choisi.
7. Karma complet : 241 tests passés d'un trait cette fois (pas de déconnexion) ; sous-ensemble Suivi 76.

## Review Triage Log

Relecture adverse (lentille `adversarial-self-review` : fuseaux, bornes de mois, perf). 0 high, 0 medium, 1 low.

- low — retenu, sans correctif : le libellé d'un jour d'un autre exercice porte l'année, celui du mois courant non (« vendredi 1er janvier » le 1er janvier 2027 : l'année est l'année courante) ; cohérent avec la vue Semaine.
- false — « le mois dérive avec le fuseau de l'appareil » : tout vient de `todayKey` (Paris) et de dates civiles `Date.UTC` ; e2e avec appareils à Los Angeles, Auckland, Paris au même instant (1er décembre).
- false — « bornes de mois fausses : J−365 un 1er/31, année bissextile, décembre→janvier » : tests unitaires et composant (J−365 = 1er et 31 décembre, 2028 bissextile, siècle non bissextile, `shiftMonth` sur le changement d'année).
- false — « mois passé qui s'affiche quand la date avance » : ancre absolue, recalée par `clampMonthStart` quand la borne avance (test dédié) ; le mois courant (`null`) suit le changement de mois à minuit de Paris.
- Perf : `monthCells` = 28 à 31 itérations sur une `Map` déjà calculée ; test 13 mois sur 365 jours × 20 entrées en moins de 5 s ; `dayCounts` inchangé (O(n) par changement du journal).

## Verification

**Commands:**
- `cd daybyday-web && npx ng build` -- build prod sans erreur : OK
- `cd daybyday-web && npx ng test --watch=false --browsers=ChromeHeadlessNoSandbox` -- 241 / 241
- `cd daybyday-web && npm run test:contrast` -- ALL PASS
- `cd daybyday-web && NODE_PATH=/opt/node22/lib/node_modules node e2e/{layout,theme,encouragement,celebration,migration,day-change,suivi}.e2e.mjs` -- ALL PASS (266, 16, 60, 83, 33, 28, 134 contrôles OK)
