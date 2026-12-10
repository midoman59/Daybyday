---
tracker_id: ""
type: epic
status: done
title: "Today focalisé et encourageant"
parent: initiative-daybyday-v2
covers: [E02]
okrs: [OKR-1, OKR-2]
invariants: [INV-1, INV-3, INV-4, INV-5, INV-6]
sources:
  - _bmad-output/initiative-daybyday-v2/initiative-daybyday-v2.md
companions:
  - _bmad-output/design-system/DESIGN.md
  - _bmad-output/design-system/EXPERIENCE.md
  - _bmad-output/arch-daybyday-v2/arch-daybyday-v2.md
after:
  - epic-nouvelle-charte
refined: true
risk: low
---

# Today focalisé et encourageant

## Description

Chaque case cochée affiche une bulle joyeuse tirée au sort parmi dix phrases validées, et la dernière case déclenche un bandeau « Journée terminée — bravo ! » avec des confettis. Les messages sont calculés sur l'appareil, sans dépendre du journal (AD-9).

## Outcome

Le créateur est encouragé à chaque case cochée et la journée se termine sur une célébration, ce qui soutient l'ouverture quotidienne de l'app (OKR-1) et les journées cochées avant le rappel du soir (OKR-2).

## OKRs

Seuils tirés de l'initiative ; Passable et Excellent non définis. Aucune mesure n'est enregistrée par l'app : le créateur constate (voir Notes).

| ID | Measure | Baseline | Passable | Good | Excellent | How Measured | Owning Stories |
| --- | --- | --- | --- | --- | --- | --- | --- |
| OKR-1 | Jours d'ouverture consécutifs | usage faible en V1 | — | ouverte chaque jour pendant 3 semaines | — | constat du créateur | 1, 2 |
| OKR-2 | Jours cochés avant le rappel du soir | inconnu | — | au moins 80 % des jours | — | constat du créateur sur 3 semaines | 1, 2 |

## Invariants

- **INV-1 — binding :** Today shall afficher uniquement les éléments de la date courante (Europe/Paris), sans élément d'un autre jour.
- **INV-3 — binding :** L'app shall permettre d'ajouter, cocher et retirer des éléments sans réseau.
- **INV-4 — binding :** Chaque écran shall respecter les contrastes WCAG AA et des cibles tactiles d'au moins 44 × 44 px.
- **INV-5 — binding :** IF le système demande un mouvement réduit, THEN l'app shall supprimer les confettis et garder le bandeau textuel.
- **INV-6 — binding :** L'app shall ne jamais afficher de série (streak), de score ni de rouge d'échec.

## Requirements

- **E02-REQ-01 — Bulle à la coche :** WHEN l'utilisateur coche une case sur Today, Today shall afficher une bulle d'encouragement.
- **E02-REQ-02 — Rien à la décoche :** WHEN l'utilisateur décoche une case sur Today, Today shall n'afficher aucune bulle d'encouragement.
- **E02-REQ-03 — Dix variantes :** Today shall tirer chaque bulle parmi les dix phrases de `EXPERIENCE.md#voice-and-tone`, sans autre texte.
- **E02-REQ-04 — Sans répétition :** WHEN Today tire une phrase, Today shall choisir une phrase différente de la précédente bulle affichée.
- **E02-REQ-05 — Durée :** Today shall retirer la bulle 1,8 s après son affichage.
- **E02-REQ-06 — Coches rapprochées :** WHEN l'utilisateur coche une case pendant qu'une bulle est visible, Today shall remplacer la bulle et relancer les 1,8 s.
- **E02-REQ-07 — Annonce polie :** Today shall annoncer la bulle en `aria-live="polite"` sans déplacer le focus.
- **E02-REQ-08 — Tirage local :** Today shall tirer la phrase sur l'appareil, sans requête réseau.
- **E02-REQ-09 — Bulle et mouvement réduit :** IF le système demande un mouvement réduit, THEN Today shall afficher et retirer la bulle sans animation.
- **E02-REQ-10 — Bandeau de fin de journée :** WHILE Today contient au moins une case et que toutes sont cochées, Today shall afficher le bandeau « Journée terminée — bravo ! ».
- **E02-REQ-11 — Confettis :** WHEN l'utilisateur coche la dernière case non cochée, Today shall lancer des confettis pendant environ 3 s.
- **E02-REQ-12 — Mouvement réduit :** IF le système demande un mouvement réduit, THEN Today shall afficher le bandeau sans lancer de confettis.
- **E02-REQ-13 — Décoche :** WHEN l'utilisateur décoche une case alors que le bandeau est affiché, Today shall retirer le bandeau et arrêter les confettis.
- **E02-REQ-14 — Confettis inertes :** Today shall laisser tous les contrôles touchables et lisibles pendant les confettis.
- **E02-REQ-15 — Bandeau annoncé :** WHEN le bandeau apparaît, Today shall l'annoncer en `role="status"` sans déplacer le focus.

## Story Coverage Matrix

| Story | Chunky Vertical Slice | Requirements Covered | Binding Invariants | OKRs Moved |
| --- | --- | --- | --- | --- |
| **1** | Une phrase joyeuse à chaque case cochée (bulle, tirage, annonce) | E02-REQ-01, 02, 03, 04, 05, 06, 07, 08, 09 | INV-3, INV-4, INV-6 | OKR-1, OKR-2 |
| **2** | La journée se termine sur un bandeau et des confettis | E02-REQ-10, 11, 12, 13, 14, 15 | INV-1, INV-3, INV-4, INV-5, INV-6 | OKR-1, OKR-2 |

## Done when

- Les dix phrases sont tirées au sort sans répétition consécutive, une bulle de 1,8 s par coche, aucune à la décoche (E02-REQ-01 à 06).
- Le bandeau et les confettis de 3 s apparaissent à la dernière case et le bandeau disparaît à la décoche (E02-REQ-10, 11, 13).
- Avec mouvement réduit, seul le bandeau reste, bulle comprise sans animation (INV-5, E02-REQ-09, 12).
- Tout fonctionne hors-ligne, avec contrastes AA et cibles de 44 px intacts (INV-3, INV-4).
- Le créateur constate l'ouverture quotidienne sur 3 semaines et au moins 80 % de jours cochés avant le rappel du soir (OKR-1, OKR-2).

## Boundaries

- Non-goal : pas de séries, de scores ni de message sur le passé ; pas de rappel (autre lot).
- Non-goal : pas de journal ni de mesure enregistrée dans l'app ; la tuile « Et celle-là ? » et le Suivi appartiennent à d'autres lots.
- Touch point : tuiles et tokens de la charte, écran Today — owner : epic-nouvelle-charte.

## References

- parent — `_bmad-output/initiative-daybyday-v2/initiative-daybyday-v2.md`, capacité E02
- design — `_bmad-output/design-system/DESIGN.md` (bulle et bandeau), `_bmad-output/design-system/EXPERIENCE.md` (voice-and-tone, accessibility-floor, flow 5)
- architecture — `_bmad-output/arch-daybyday-v2/arch-daybyday-v2.md` (AD-1, AD-9)

## Notes

- Decision (2026-12-10) : pas d'offre Sally ni Winston ; les composants sont déjà décrits dans `DESIGN.md` et `EXPERIENCE.md`, les messages sont locaux (AD-9) et l'enjeu est personnel.
- Decision (2026-12-10) : coupe en deux stories (bulle, puis célébration) ; elles touchent le même écran Today et se construisent en file.
- Source conflict : `EXPERIENCE.md#state-patterns`, ligne « Tout est fait », dit « Pas de confettis ni de message de félicitations » ; `DESIGN.md`, `EXPERIENCE.md` (flow 5, célébration) et l'initiative prévoient bandeau et confettis. Ce plan suit la célébration ; la ligne d'état est à corriger par Sally.
- Assumption : le bandeau reste affiché tant que toutes les cases sont cochées, y compris à la réouverture ou après retrait d'une case ; les confettis ne partent qu'à la coche de la dernière case. À confirmer.
- Assumption : décocher puis recocher la dernière case relance les confettis. À confirmer.
- Assumption : à la dernière case, la bulle et le bandeau s'affichent ensemble. À confirmer.
- Assumption : avec mouvement réduit, la bulle garde ses 1,8 s sans animation (EXPERIENCE ne désactive que la célébration et les animations). À confirmer.
- Parked: OKR-1, OKR-2 — constat du créateur sur 3 semaines, sans mesure dans l'app.
- Assumption : OKR-1 et OKR-2 se constatent à la main ; l'app n'enregistre rien (aucune télémétrie, AD-1 et AD-9). Le Suivi du lot 4 pourra aider pour OKR-2.
- Assumption : le retour haptique de la coche (`EXPERIENCE.md#interaction-primitives`) n'est pas dans ce lot. À confirmer.
- Assumption : le tirage « sans répétition » compare avec la dernière phrase affichée depuis l'ouverture de l'app ; il n'est pas conservé entre deux ouvertures.
