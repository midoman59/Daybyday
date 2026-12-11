---
id: 2
type: story
title: "Je passe au mois et je remonte sur un an"
parent: epic-suivi
covers: [E04-REQ-30, E04-REQ-31, E04-REQ-32, E04-REQ-33, E04-REQ-34, E04-REQ-35, E04-REQ-36, E04-REQ-37, E04-REQ-38]
invariants: [INV-4, INV-6]
context: [_bmad-output/design-system/DESIGN.md, _bmad-output/design-system/EXPERIENCE.md, _bmad-output/design-system/.working/screens-2.html, daybyday-web/src/app/core/services/paris-date.ts]
after: [1]
refined: true
hitl: false
risk: low
---

# Je passe au mois et je remonte sur un an

## Description

L'utilisateur bascule sur le mois civil dans la même grille, avec les mêmes états, et remonte de mois en mois jusqu'à un an en arrière.

## Requirements

- **E04-REQ-30 — Bascule :** L'écran shall proposer une bascule « Semaine » / « Mois » dont le segment actif est annoncé comme appuyé.
- **E04-REQ-31 — Vue Mois :** WHEN l'utilisateur choisit Mois, l'écran shall afficher le mois civil du jour, une case par jour, sous l'initiale de son jour de la semaine.
- **E04-REQ-32 — Retour à la période courante :** WHEN l'utilisateur change de vue, l'écran shall afficher la période de la nouvelle vue contenant la date du jour.
- **E04-REQ-33 — Mois voisin :** WHEN l'utilisateur touche une flèche en vue Mois, l'écran shall afficher le mois précédent ou suivant.
- **E04-REQ-34 — Un an en arrière, en mois :** La vue Mois shall permettre de remonter jusqu'au mois contenant la date du jour moins 365 jours, pas au-delà.
- **E04-REQ-35 — Pas de futur, en mois :** La vue Mois shall ne pas afficher de mois postérieur à celui de la date du jour.
- **E04-REQ-36 — Mêmes états en Mois :** La vue Mois shall appliquer les mêmes états, formes, libellés accessibles et légende que la vue Semaine.
- **E04-REQ-37 — Changement de jour en Mois :** WHEN la date de Paris change pendant que la vue Mois est ouverte, l'écran shall déplacer le repère d'aujourd'hui.
- **E04-REQ-38 — Bascule tactile :** Chaque segment de la bascule shall mesurer au moins 44 px de haut et 44 px de large, à 360, 390 et 1200 px.

## Invariants & Boundaries

- Binding invariants : `INV-4` (cibles 44 px, contrastes AA), `INV-6` (ni rouge, ni série, ni score).
- Must not change : la vue Semaine, ses états, ses libellés et ses bornes (story 1) ; Today, Backlog et le journal.
- Hors périmètre : numéro du jour visible dans les cases, tuiles de chiffres, mémorisation de la vue choisie, détail d'un jour.

## Verification

| Case / ID | Input / Condition | Expected Observable Output | Check Method |
| --- | --- | --- | --- |
| E04-REQ-30, 38 | Écran Suivi à 360, 390 et 1200 px | Bascule « Semaine » / « Mois », segment actif annoncé appuyé, segments d'au moins 44 × 44 px | Test de composant et de mise en page |
| E04-REQ-31 | Date simulée vendredi 11 décembre 2026, choisir Mois | Titre « Décembre 2026 », 31 cases, le 1er décembre sous « M » (mardi) | Test de composant avec horloge |
| E04-REQ-32 | Naviguer deux semaines en arrière, puis Mois, puis Semaine | Chaque changement de vue affiche la période contenant la date du jour | Test de composant |
| E04-REQ-33 | Flèches en vue Mois | Mois précédent et suivant, titre mis à jour | Test de composant |
| E04-REQ-34, 35 | Mois courant puis remonter jusqu'à la butée ; mois courant et flèche suivante | Dernier mois affiché : celui contenant date − 365 ; flèche précédente désactivée ensuite ; flèche suivante désactivée sur le mois courant | Test de composant avec horloge |
| E04-REQ-36 | Même journal de test en Semaine puis en Mois | Mêmes états, formes, libellés accessibles (« mardi 8 : en partie ») et légende sur les jours communs | Test de composant comparant les deux vues |
| E04-REQ-37 | Horloge avancée de minuit de Paris en vue Mois, dernier jour du mois compris | Repère d'aujourd'hui sur le jour suivant, mois courant recalculé | Test de composant avec horloge |

Verify : sur Suivi, choisir Mois : le mois courant s'aligne sous L M M J V S D, les états sont identiques à la semaine, la flèche précédente s'arrête au mois d'il y a un an, et le repère d'aujourd'hui suit le changement de date de Paris.

## References

- parent — `_bmad-output/initiative-daybyday-v2/tickets/epic-suivi/epic-suivi.md`, sections Requirements et Notes
- design — `_bmad-output/design-system/DESIGN.md` (Bascule Semaine / Mois, Cases du Suivi)
- design — `_bmad-output/design-system/EXPERIENCE.md` (Information Architecture, Accessibility Floor, Flow 7)
- design — `_bmad-output/design-system/.working/screens-2.html` (section `#s-suivi`, fonction `perMonth`)
- architecture — `_bmad-output/arch-daybyday-v2/arch-daybyday-v2.md` (AD-3)

## Notes

- Assumption : la grille du mois décale le premier jour sous son jour de la semaine (lundi en tête) ; un mois peut occuper six lignes (31 jours commençant un dimanche).
- Assumption : en vue Mois, les jours du mois avant la date d'il y a un an (premier mois affiché) s'affichent « pas faite ».
- Assumption : changer de vue ramène à la période courante et la vue n'est pas mémorisée ; à confirmer avec l'epic.
- Risque faible : la vue Mois réutilise le calcul et la grille de la story 1 ; seules la bascule, l'alignement et les bornes sont neuves.
