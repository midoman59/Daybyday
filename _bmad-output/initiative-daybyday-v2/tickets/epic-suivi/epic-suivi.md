---
tracker_id: ""
type: epic
title: "Écran Suivi"
parent: initiative-daybyday-v2
covers: [E04]
okrs: []
invariants: [INV-4, INV-6]
sources:
  - _bmad-output/initiative-daybyday-v2/initiative-daybyday-v2.md
companions:
  - _bmad-output/design-system/DESIGN.md
  - _bmad-output/design-system/EXPERIENCE.md
  - _bmad-output/arch-daybyday-v2/arch-daybyday-v2.md
after:
  - epic-journal-par-jour
  - epic-nouvelle-charte
refined: false
risk: low
---

# Écran Suivi

## Description

L'utilisateur voit sa semaine ou son mois en cases d'intensité d'indigo, sur un an d'historique, sans aucun rouge.

## Outcome

Le créateur voit d'un coup d'œil s'il a bien suivi ses tâches sur la semaine ou le mois.

## Invariants

- **INV-4 — binding :** Chaque écran shall respecter les contrastes WCAG AA et des cibles tactiles d'au moins 44 × 44 px.
- **INV-6 — binding :** L'app shall ne jamais afficher de série (streak), de score ni de rouge d'échec.

## Done when

- Les trois états (complète, en partie, pas faite) se distinguent par la forme et la couleur, avec libellé accessible.
- La bascule Semaine / Mois et la navigation de période fonctionnent sur un an d'historique.

## Boundaries

- Non-goal : Pas de statistiques, de moyennes ni de comparaison ; rien du passé sur Today.

## References

- parent — `_bmad-output/initiative-daybyday-v2/initiative-daybyday-v2.md`, capacité E04
- design — `_bmad-output/design-system/DESIGN.md`, `_bmad-output/design-system/EXPERIENCE.md`
- architecture — `_bmad-output/arch-daybyday-v2/arch-daybyday-v2.md`
