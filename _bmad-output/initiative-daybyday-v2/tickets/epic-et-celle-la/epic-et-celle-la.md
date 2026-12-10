---
tracker_id: ""
type: epic
title: "Tuile « Et celle-là ? »"
parent: initiative-daybyday-v2
covers: [E05]
okrs: []
invariants: [INV-2]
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

# Tuile « Et celle-là ? »

## Description

Chaque jour, une vieille idée du Backlog est proposée avec trois choix : Aujourd'hui, Garder, Jeter.

## Outcome

Le Backlog reste vivant parce qu'une vieille idée par jour est tranchée sans corvée de tri.

## Invariants

- **INV-2 — binding :** L'app shall conserver l'ordre de création des éléments de l'utilisateur, sans tri automatique.

## Done when

- La même idée est proposée sur tous les appareils pour une date donnée.
- Les trois actions modifient la liste comme décrit dans `EXPERIENCE.md`.

## Boundaries

- Non-goal : Pas de tri ni de reclassement du Backlog ; pas d'archivage « Un jour ».

## References

- parent — `_bmad-output/initiative-daybyday-v2/initiative-daybyday-v2.md`, capacité E05
- design — `_bmad-output/design-system/DESIGN.md`, `_bmad-output/design-system/EXPERIENCE.md`
- architecture — `_bmad-output/arch-daybyday-v2/arch-daybyday-v2.md`
