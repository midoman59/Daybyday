---
title: 'La journée se termine sur un bandeau et des confettis'
type: feature
ticket: 'story-la-journee-se-termine-sur-un-bandeau-et-des-confettis'
created: '2026-12-10'
status: built
baseline_revision: 'b321441aef9c69a04e5178805c8435e58d03039e'
route: full
route_source: auto
risk: low
review: quick
review_source: auto
lenses_ran: [self-review, adversarial-self-review]
review_loop_iteration: 0
context:
  - _bmad-output/design-system/DESIGN.md
  - _bmad-output/design-system/EXPERIENCE.md
  - daybyday-web/src/app/features/today/today.component.ts
  - daybyday-web/src/app/features/today/today.component.html
  - _bmad-output/arch-daybyday-v2/arch-daybyday-v2.md
---

<frozen-after-approval reason="human-owned intent — do not modify unless human renegotiates">

## Intent

**Traces:** E02-REQ-10, E02-REQ-11, E02-REQ-12, E02-REQ-13, E02-REQ-14, E02-REQ-15 · INV-1, INV-3, INV-4, INV-5, INV-6 · OKR-1, OKR-2

**Problem:** La dernière case cochée ne donne aucune fête ; la journée ne se termine pas sur une célébration qui soutient l'ouverture quotidienne (OKR-1) et les journées cochées (OKR-2).

**Approach:** Un bandeau (tuile `primary`, icône `party-popper`, « Journée terminée — bravo ! », `role="status"`) sous la tuile héros tant que Today a au moins une case et que toutes sont cochées ; une pluie de confettis CSS indigo (~3 s, `pointer-events: none`) à la coche de la dernière case seulement, supprimée en mouvement réduit. Succès : cocher la dernière case affiche bandeau + confettis, décocher retire le bandeau, mouvement réduit garde le bandeau seul, hors-ligne.

## Boundaries & Constraints

**Always:** INV-1 seule la date courante compte (aucune logique de jour ajoutée) ; INV-3 aucune requête réseau ; INV-4 contraste AA (`on-primary`/`primary`), cibles ≥ 44 px inchangées, confettis inertes ; INV-5 zéro confetti en mouvement réduit, bandeau gardé ; INV-6 aucune série, score ni rouge ; modèle de données et clés de stockage inchangés ; anneau n/total, ordre des éléments et bulle de la story 1 inchangés.

**Never:** dépendance au journal (lot 3) ; message sur le passé ; écran Suivi ; retour haptique ; nouvelle dépendance npm ; modification du store.

## I/O & Edge-Case Matrix

| ID | Scenario | Input / State | Expected Output / Behavior | Error Handling |
|----|----------|--------------|---------------------------|----------------|
| E02-REQ-10 | Bandeau | 3 cases toutes cochées | Bandeau sous la tuile héros, sous-titre héros « Journée terminée. » | No error expected |
| E02-REQ-10 | Today vide | 0 case | Aucun bandeau | No error expected |
| E02-REQ-10 | Rechargement | Tout coché à l'ouverture | Bandeau, aucun confetti | No error expected |
| E02-REQ-11 | Dernière case | Cocher la dernière non cochée | Confettis ~3 s (36 pièces) puis retirés | Minuteur annulé à la décoche et à la destruction |
| E02-REQ-11 | Pas la dernière | Cocher une case sur deux restantes | Aucun confetti ni bandeau | No error expected |
| E02-REQ-12 / INV-5 | Mouvement réduit | `reduce`, cocher la dernière | Bandeau, zéro confetti | No error expected |
| E02-REQ-13 | Décoche | Décocher, bandeau affiché | Bandeau, sous-titre et confettis retirés ; recoche relance les confettis | No error expected |
| E02-REQ-14 / INV-4 | Confettis inertes | Pendant les confettis, 390 px | `pointer-events: none`, `aria-hidden`, 0 cible < 44 px, 0 débordement | No error expected |
| E02-REQ-15 | Annonce | Apparition | `role="status"`, focus inchangé | No error expected |
| INV-3 | Hors-ligne | Réseau coupé, cocher la dernière | Bandeau + confettis, zéro requête | No error expected |
| INV-4 | Contraste | Clair et sombre | `on-primary` sur `primary` ≥ 4,5:1 | No error expected |
| INV-6 | Mots interdits | Bandeau affiché | Aucun score, série, rouge | No error expected |

</frozen-after-approval>

## Code Map

- `daybyday-web/src/app/features/today/celebration.ts` -- nouveau : `CELEBRATION_DURATION_MS` (3000) et 36 pièces déterministes (position, délai, durée, taille, dérive, rotation, teinte).
- `daybyday-web/src/app/features/today/today.component.ts` -- `allDone`, `celebrating`, `showConfetti`, `startCelebration` (dans `toggleDone` quand la case passe à cochée et que `allDone`), `effect` qui arrête la célébration dès que `allDone` est faux ; mouvement réduit lu via `matchMedia` à la construction.
- `today.component.html` / `.scss` -- sous-titre héros, tuile bandeau (`tile--hero`, `role="status"`), couche `.confetti` fixe, `aria-hidden`, animation CSS `confetti-fall`, `display: none` en `prefers-reduced-motion` (ceinture et bretelles).
- `daybyday-web/scripts/contrast.mjs` -- couple `on-primary/primary (bandeau, sous-titre héros)`.
- `daybyday-web/e2e/celebration.e2e.mjs` -- nouvel e2e ; `today.component.spec.ts` -- 7 tests ajoutés.
- `day-by-day-store.service.ts` -- NON modifié.

## Tasks & Acceptance

**Execution:**
- [x] `celebration.ts` + `today.component.ts` -- état dérivé du bandeau, déclenchement des confettis à la coche de la dernière case, arrêt à la décoche/ajout/retrait -- REQ-10/11/12/13
- [x] `today.component.html` + `.scss` -- bandeau, sous-titre héros, couche de confettis inerte, mouvement réduit -- REQ-10/12/14/15, INV-4/5/6
- [x] `today.component.spec.ts` -- bandeau, durée 3 s (horloge simulée), décoche/recoche, rechargement, retrait, mouvement réduit
- [x] `contrast.mjs` -- couple bandeau -- INV-4
- [x] `e2e/celebration.e2e.mjs` -- 390 px clair/sombre/mouvement réduit, hors-ligne, décoche, cibles, débordement, rechargement

**Acceptance Criteria:**
- E02-REQ-10..15 et INV-1/3/4/5/6 comme dans la matrice ; build prod, `ng test`, `test:contrast`, e2e existants et nouveau verts.

## Implementation Notes

Décisions (autonomes, aucun humain présent ; les hypothèses de l'epic sont appliquées telles quelles, non confirmées) :
- Bandeau = état dérivé (`total > 0` et tout coché), donc présent à la réouverture et après retrait d'une case ; confettis uniquement à la coche de la dernière case (jamais au rechargement, à la synchronisation d'un autre appareil, ni quand retirer la dernière case non cochée complète la journée) ; décocher puis recocher relance 3 s.
- Bulle (story 1) et bandeau s'affichent ensemble à la dernière case ; bulle inchangée.
- Conflit de sources : `EXPERIENCE.md#state-patterns` (« Tout est fait » : pas de confettis) contre DESIGN/flow 5 : on suit DESIGN/flow 5 ; on garde du tableau d'états le sous-titre « Journée terminée. » dans la tuile héros. Ligne à corriger par Sally.
- Confettis : 36 `<span>` CSS, valeurs déterministes (pas d'aléa), teintes `primary`, `on-primary-soft`, `primary` mélangé au fond ; chute ≤ 3 s (délai ≤ 0,4 s + durée ≤ 2,6 s), puis retirés du DOM à 3 000 ms. Zéro dépendance. `position: fixed`, `overflow: hidden`, `z-index: 10` sous la bulle (11) ; `pointer-events: none`, `aria-hidden`.
- Mouvement réduit : `matchMedia` à la construction (aucun confetti rendu) + `display: none` CSS si la préférence change en cours de session.
- Bandeau annoncé : `role="status"` sur la tuile elle-même, insérée dans le DOM à l'apparition (pas de région persistante : elle laisserait un trou dans la grille). Risque résiduel : certains lecteurs d'écran annoncent moins fiablement un `status` inséré avec son texte ; la bulle garde sa région persistante.
- Pas de changement de jour en direct dans l'app (le rollover du store ne s'exécute qu'au démarrage) : hors périmètre, non modifié.

## Plan Change Log

## Review Triage Log

Auto-relecture puis relecture adverse du diff (aucun sous-agent ni humain). Cas limites vérifiés : dernière case retirée de Today (bandeau retiré, ou bandeau sans confetti si c'était la dernière non cochée) ; tâche supprimée du backlog (la ligne disparaît de `rows`, bandeau recalculé, pas de confetti) ; minuit (aucune bascule en direct : le bandeau d'hier reste jusqu'au rechargement, comportement V1 inchangé ; au rechargement l'état est celui du nouveau jour, sans confetti) ; changement de l'état par synchronisation (bandeau suit, pas de confetti) ; destruction du composant (minuteurs annulés) ; coche, décoche, recoche avant exécution de l'effet (minuteur relancé proprement). 0 constat bloquant. Relecture indépendante recommandée.

## Design Notes

`showConfetti = celebrating && allDone && !reducedMotion`. Le signal `celebrating` n'est armé que par `toggleDone` (coche) ; l'`effect` le désarme dès que `allDone` devient faux, ce qui couvre décoche, ajout d'une case, retrait de la dernière case cochée.

## Verification

**Commands:**
- `cd daybyday-web && npx ng build` -- build prod OK
- `cd daybyday-web && npx ng test --watch=false --browsers=ChromeHeadlessNoSandbox` -- 50 SUCCESS
- `cd daybyday-web && npm run test:contrast` -- ALL PASS
- `cd daybyday-web && NODE_PATH=/opt/node22/lib/node_modules node e2e/{layout,theme,encouragement,celebration}.e2e.mjs` -- ALL PASS (celebration : 83 OK)
