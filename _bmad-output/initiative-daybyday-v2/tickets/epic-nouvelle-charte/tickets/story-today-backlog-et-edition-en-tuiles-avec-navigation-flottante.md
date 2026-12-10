---
id: 2
type: story
title: "Today, Backlog et Édition en tuiles avec navigation flottante"
parent: epic-nouvelle-charte
covers: [E01-REQ-06, E01-REQ-07, E01-REQ-08, E01-REQ-09, E01-REQ-10, E01-REQ-11]
invariants: [INV-2, INV-3, INV-4]
context: [_bmad-output/design-system/DESIGN.md, _bmad-output/design-system/EXPERIENCE.md, _bmad-output/design-system/.working/screens-2.html, _bmad-output/design-system/.working/color-themes-1.html]
after: [1]
refined: true
hitl: false
risk: medium
---

# Today, Backlog et Édition en tuiles avec navigation flottante

## Description

Les trois écrans existants adoptent la grille bento et la pilule de navigation, avec les mêmes fonctions qu'en V1.

## Requirements

- **E01-REQ-06 — Today en tuiles :** Today shall présenter la tuile héros (date, titre, anneau n/total), la tuile liste et deux tuiles d'action.
- **E01-REQ-07 — Backlog en tuiles :** Backlog shall présenter recherche, filtres Tâches et Habitudes, liste et un bouton « + » rond.
- **E01-REQ-08 — Édition :** L'écran d'édition shall présenter la bascule Tâche/Habitude, le nom, sept pastilles de jours de 48 px et « Enregistrer ».
- **E01-REQ-09 — Navigation :** L'app shall afficher une pilule flottante avec les destinations existantes et une marge basse de 96 px sous le contenu.
- **E01-REQ-10 — Accessibilité :** Chaque écran shall respecter les cibles de 44 × 44 px minimum à 360, 390 et 1200 px, sans débordement horizontal.
- **E01-REQ-11 — Aucune régression :** Chaque comportement de la V1 shall fonctionner comme avant, hors-ligne compris.
- **E01-REQ-10a — Largeur :** WHEN la largeur dépasse 600 px, l'app shall passer à quatre colonnes avec un contenu d'au plus 960 px.

## Invariants & Boundaries

- Binding invariants : `INV-2` (aucun tri), `INV-3` (hors-ligne), `INV-4` (accessibilité).
- Must not change : l'ordre des éléments (du plus ancien au plus récent), les règles V1 de Today et du Backlog.
- Hors périmètre : la destination Suivi de la navigation (arrive avec son lot), les encouragements, le journal.

## Verification

| Case / ID | Input / Condition | Expected Observable Output | Check Method |
| --- | --- | --- | --- |
| E01-REQ-06 | Ouverture de Today avec 5 éléments | Hero avec anneau 0/5, liste, deux tuiles d'action | Test d'interface |
| E01-REQ-07 | Recherche « den » dans Backlog | Liste filtrée, ordre inchangé | Test d'interface |
| E01-REQ-08 | Édition d'une Habit | 7 pastilles de 48 px, Enregistrer désactivé sans jour | Test d'interface |
| E01-REQ-09 | Défilement jusqu'en bas | Dernier élément visible au-dessus de la pilule | Capture d'écran |
| E01-REQ-10 / 10a | Largeurs 360, 390, 1200 px | 0 cible sous 44 px, 0 débordement, 4 colonnes au-delà de 600 px | Script Playwright de mesure |
| E01-REQ-11 | Parcours V1 complet (ajouter, cocher, retirer, supprimer, changer de jour) | Mêmes résultats qu'avant | Tests existants + parcours manuel |

Verify : sur un téléphone, les trois écrans ressemblent à la maquette, tout bouton se touche facilement, et ajouter, cocher, retirer et supprimer un élément fonctionnent comme avant, hors-ligne.

## References

- parent — `_bmad-output/initiative-daybyday-v2/tickets/epic-nouvelle-charte/epic-nouvelle-charte.md`, section Requirements
- design — `_bmad-output/design-system/DESIGN.md#components`, `_bmad-output/design-system/EXPERIENCE.md#component-patterns`, `_bmad-output/design-system/EXPERIENCE.md#state-patterns`
- maquette — `_bmad-output/design-system/.working/screens-2.html`

## Notes

- Assumption : la destination Suivi est ajoutée à la navigation par le lot Suivi ; la pilule est construite pour accepter une destination de plus.
