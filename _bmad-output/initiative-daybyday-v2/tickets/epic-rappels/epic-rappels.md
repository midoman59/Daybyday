---
tracker_id: ""
type: epic
title: "Rappels du matin et du soir"
parent: initiative-daybyday-v2
covers: [E07]
okrs: [OKR-2, OKR-3, OKR-5]
invariants: [INV-8]
sources:
  - _bmad-output/initiative-daybyday-v2/initiative-daybyday-v2.md
companions:
  - _bmad-output/design-system/DESIGN.md
  - _bmad-output/design-system/EXPERIENCE.md
  - _bmad-output/arch-daybyday-v2/arch-daybyday-v2.md
after:
  - epic-synchronisation
refined: false
risk: medium
---

# Rappels du matin et du soir

## Description

L'Android reçoit une notification à 9 h et à 17 h 50, heure de Paris, sans doublon.

## Outcome

Le créateur est relancé deux fois par jour et n'oublie plus de saisir ni de cocher.

## Invariants

- **INV-8 — binding :** La solution shall fonctionner sans frais et sans carte bancaire.

## Done when

- Les deux rappels arrivent à ± 10 min pendant 3 jours consécutifs (OKR-3).
- Aucune notification en double (service worker personnalisé, AD-6).

## Boundaries

- Non-goal : Pas de rappel sur iPad ni PC ; pas de rappel supplémentaire ; pas de saut intelligent du rappel du soir.

## References

- parent — `_bmad-output/initiative-daybyday-v2/initiative-daybyday-v2.md`, capacité E07
- design — `_bmad-output/design-system/DESIGN.md`, `_bmad-output/design-system/EXPERIENCE.md`
- architecture — `_bmad-output/arch-daybyday-v2/arch-daybyday-v2.md`
