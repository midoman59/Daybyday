---
tracker_id: ""
type: epic
title: "Today focalisé et encourageant"
parent: initiative-daybyday-v2
covers: [E02]
okrs: [OKR-1, OKR-2]
invariants: [INV-1, INV-5, INV-6]
sources:
  - _bmad-output/initiative-daybyday-v2/initiative-daybyday-v2.md
companions:
  - _bmad-output/design-system/DESIGN.md
  - _bmad-output/design-system/EXPERIENCE.md
  - _bmad-output/arch-daybyday-v2/arch-daybyday-v2.md
after:
  - epic-nouvelle-charte
refined: false
risk: low
---

# Today focalisé et encourageant

## Description

Chaque case cochée affiche un message joyeux tiré au sort, et la dernière case déclenche confettis et bandeau de fin de journée.

## Outcome

Le créateur est encouragé à chaque case cochée et la journée se termine sur une célébration.

## Invariants

- **INV-1 — binding :** Today shall afficher uniquement les éléments de la date courante (Europe/Paris), sans élément d'un autre jour.
- **INV-5 — binding :** IF le système demande un mouvement réduit, THEN l'app shall supprimer les confettis et garder le bandeau textuel.
- **INV-6 — binding :** L'app shall ne jamais afficher de série (streak), de score ni de rouge d'échec.

## Done when

- Les dix messages sont tirés au sort sans répétition consécutive.
- La célébration se déclenche à la dernière case et disparaît à la décoche ; avec mouvement réduit, seul le bandeau reste (INV-5).

## Boundaries

- Non-goal : Pas de séries, de scores ni de message sur le passé ; pas de rappel (autre lot).

## References

- parent — `_bmad-output/initiative-daybyday-v2/initiative-daybyday-v2.md`, capacité E02
- design — `_bmad-output/design-system/DESIGN.md`, `_bmad-output/design-system/EXPERIENCE.md`
- architecture — `_bmad-output/arch-daybyday-v2/arch-daybyday-v2.md`
