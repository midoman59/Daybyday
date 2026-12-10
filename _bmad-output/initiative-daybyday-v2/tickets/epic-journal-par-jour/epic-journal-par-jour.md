---
tracker_id: ""
type: epic
title: "Journal par jour et migration V1"
parent: initiative-daybyday-v2
covers: [E03]
okrs: []
invariants: [INV-1, INV-2, INV-3]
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

# Journal par jour et migration V1

## Description

L'app garde une trace de chaque jour en local, calcule le Backlog sans changement de jour exécuté, et reprend les données V1 sans perte.

## Outcome

Le créateur ne perd aucune donnée V1 et l'app se comporte identiquement quel que soit l'appareil qui s'ouvre en premier.

## Invariants

- **INV-1 — binding :** Today shall afficher uniquement les éléments de la date courante (Europe/Paris), sans élément d'un autre jour.
- **INV-2 — binding :** L'app shall conserver l'ordre de création des éléments de l'utilisateur, sans tri automatique.
- **INV-3 — binding :** L'app shall permettre d'ajouter, cocher et retirer des éléments sans réseau.

## Done when

- Les données V1 existantes sont converties sans perte et l'ancienne sauvegarde est conservée (AD-8).
- Les règles du Backlog de la V1 produisent les mêmes résultats, calculées depuis le journal (AD-3).
- Les entrées de plus d'un an sont purgées.

## Boundaries

- Non-goal : Pas de serveur ni de synchronisation (lot 6) ; pas d'écran Suivi (lot 4).

## References

- parent — `_bmad-output/initiative-daybyday-v2/initiative-daybyday-v2.md`, capacité E03
- design — `_bmad-output/design-system/DESIGN.md`, `_bmad-output/design-system/EXPERIENCE.md`
- architecture — `_bmad-output/arch-daybyday-v2/arch-daybyday-v2.md`
