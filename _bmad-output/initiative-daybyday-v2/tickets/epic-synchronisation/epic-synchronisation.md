---
tracker_id: ""
type: epic
title: "Synchronisation entre mes appareils"
parent: initiative-daybyday-v2
covers: [E06]
okrs: [OKR-4, OKR-5]
invariants: [INV-3, INV-7, INV-8]
sources:
  - _bmad-output/initiative-daybyday-v2/initiative-daybyday-v2.md
companions:
  - _bmad-output/design-system/DESIGN.md
  - _bmad-output/design-system/EXPERIENCE.md
  - _bmad-output/arch-daybyday-v2/arch-daybyday-v2.md
after: []
refined: false
risk: high
---

# Synchronisation entre mes appareils

## Description

Une preuve technique valide le serveur gratuit, puis la même liste se synchronise entre Android, iPad et PC par code secret, avec réglages et pastille d'état.

## Outcome

Le créateur retrouve la même liste sur ses trois appareils, sans compte et sans frais.

## Invariants

- **INV-3 — binding :** L'app shall permettre d'ajouter, cocher et retirer des éléments sans réseau.
- **INV-7 — binding :** Le serveur shall ne jamais journaliser le code de synchronisation ni le recevoir dans une URL.
- **INV-8 — binding :** La solution shall fonctionner sans frais et sans carte bancaire.

## Done when

- La preuve technique a décidé de la pile et son résultat est enregistré dans `arch-daybyday-v2` (plan de validation, tests 1, 2, 3 et 8).
- Une case cochée sur un appareil apparaît sur les deux autres en moins de 10 s, sans perte après retour hors-ligne (OKR-4).
- Aucun coût ni carte bancaire (OKR-5).

## Notes

- Decision (2026-12-10) : la preuve technique démarre tout de suite, en parallèle du lot 1 ; les stories de synchronisation, une fois détaillées, attendront le lot 3 (journal) et le lot 1 (Réglages).
- Decision (2026-12-10) : seuls le lot 1 et la preuve technique sont détaillés maintenant ; les autres lots le seront à leur tour, pour que les critères restent à jour.

## Boundaries

- Non-goal : Pas de rappels (lot 7), pas de compte Google ou e-mail, pas de partage avec d'autres personnes.

## References

- parent — `_bmad-output/initiative-daybyday-v2/initiative-daybyday-v2.md`, capacité E06
- design — `_bmad-output/design-system/DESIGN.md`, `_bmad-output/design-system/EXPERIENCE.md`
- architecture — `_bmad-output/arch-daybyday-v2/arch-daybyday-v2.md`
