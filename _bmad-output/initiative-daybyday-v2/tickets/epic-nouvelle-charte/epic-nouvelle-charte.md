---
tracker_id: ""
type: epic
status: done
title: "Nouvelle charte sur les écrans existants"
parent: initiative-daybyday-v2
covers: [E01]
okrs: []
invariants: [INV-2, INV-3, INV-4]
sources:
  - _bmad-output/initiative-daybyday-v2/initiative-daybyday-v2.md
companions:
  - _bmad-output/design-system/DESIGN.md
  - _bmad-output/design-system/EXPERIENCE.md
  - _bmad-output/arch-daybyday-v2/arch-daybyday-v2.md
after: []
refined: true
risk: medium
---

# Nouvelle charte sur les écrans existants

## Description

Les écrans Today, Backlog et Édition adoptent la charte Indigo nuit : thème qui suit le téléphone, icônes Lucide, tuiles bento, navigation flottante et un écran Réglages pour l'apparence.

## Outcome

Le créateur retrouve ses trois écrans habituels, avec les mêmes fonctions qu'en V1, dans la nouvelle charte, en clair comme en sombre.

## Invariants

- **INV-2 — binding :** L'app shall conserver l'ordre de création des éléments de l'utilisateur, sans tri automatique.
- **INV-3 — binding :** L'app shall permettre d'ajouter, cocher et retirer des éléments sans réseau.
- **INV-4 — binding :** Chaque écran shall respecter les contrastes WCAG AA et des cibles tactiles d'au moins 44 × 44 px.

## Requirements

- **E01-REQ-01 — Thème Auto :** WHEN l'app s'ouvre, elle shall appliquer le thème clair ou sombre du système, sauf choix manuel enregistré.
- **E01-REQ-02 — Choix manuel :** WHEN l'utilisateur choisit Auto, Clair ou Sombre dans Réglages › Apparence, l'app shall appliquer ce thème sans rechargement et le retenir.
- **E01-REQ-03 — Tokens :** Chaque écran shall utiliser les couleurs, rayons, espacements et typographies de `DESIGN.md`, avec des valeurs distinctes en sombre.
- **E01-REQ-04 — Police hors-ligne :** L'app shall servir Plus Jakarta Sans depuis ses propres fichiers, disponibles hors-ligne.
- **E01-REQ-05 — Icônes :** L'app shall afficher uniquement des icônes Lucide, avec un nom accessible pour toute icône seule.
- **E01-REQ-06 — Today en tuiles :** Today shall présenter la tuile héros avec date, titre et anneau n/total, la tuile liste, et deux tuiles d'action.
- **E01-REQ-07 — Backlog en tuiles :** Backlog shall présenter recherche, filtres Tâches et Habitudes, liste, et un bouton « + » rond.
- **E01-REQ-08 — Édition :** L'écran d'édition shall présenter la bascule Tâche/Habitude, le nom, sept pastilles de jours de 48 px, et « Enregistrer ».
- **E01-REQ-09 — Navigation :** L'app shall afficher une pilule flottante avec les destinations existantes, sans masquer le contenu (marge basse de 96 px).
- **E01-REQ-10 — Accessibilité :** Chaque écran shall respecter les contrastes AA et des cibles d'au moins 44 × 44 px à 360, 390 et 1200 px, sans débordement horizontal.
- **E01-REQ-11 — Aucune régression :** Chaque comportement de la V1 shall fonctionner comme avant, hors-ligne compris.

## Story Coverage Matrix

| Story | Chunky Vertical Slice | Requirements Covered | Binding Invariants | OKRs Moved |
| --- | --- | --- | --- | --- |
| **1** | L'app s'ouvre dans la nouvelle charte, clair et sombre, avec Réglages › Apparence | E01-REQ-01, E01-REQ-02, E01-REQ-03, E01-REQ-04, E01-REQ-05 | INV-3, INV-4 | — |
| **2** | Today, Backlog et Édition en tuiles bento avec navigation flottante | E01-REQ-06, E01-REQ-07, E01-REQ-08, E01-REQ-09, E01-REQ-10, E01-REQ-11 | INV-2, INV-3, INV-4 | — |

## Done when

- Les trois écrans respectent `DESIGN.md` en clair et en sombre, vérifiés à 360, 390 et 1200 px (INV-4).
- Tous les comportements de la V1 fonctionnent comme avant, hors-ligne compris (INV-3).
- Aucune icône Material Symbols ni police Roboto ne reste dans l'app.

## Boundaries

- Non-goal : Aucun nouveau comportement : pas d'encouragement, de journal, de Suivi, de synchronisation ni de rappel. La destination Suivi de la navigation arrive avec son lot.

## References

- parent — `_bmad-output/initiative-daybyday-v2/initiative-daybyday-v2.md`, capacité E01
- design — `_bmad-output/design-system/DESIGN.md`, `_bmad-output/design-system/EXPERIENCE.md`
- architecture — `_bmad-output/arch-daybyday-v2/arch-daybyday-v2.md`
