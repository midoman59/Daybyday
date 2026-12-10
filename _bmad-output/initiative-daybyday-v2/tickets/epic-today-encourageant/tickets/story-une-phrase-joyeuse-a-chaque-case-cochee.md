---
id: 1
type: story
title: "Une phrase joyeuse à chaque case cochée"
parent: epic-today-encourageant
covers: [E02-REQ-01, E02-REQ-02, E02-REQ-03, E02-REQ-04, E02-REQ-05, E02-REQ-06, E02-REQ-07, E02-REQ-08, E02-REQ-09]
okrs: [OKR-1, OKR-2]
invariants: [INV-3, INV-4, INV-6]
context: [_bmad-output/design-system/DESIGN.md, _bmad-output/design-system/EXPERIENCE.md, daybyday-web/src/app/features/today/today.component.ts, daybyday-web/src/app/features/today/today.component.html]
after: [epic-nouvelle-charte]
refined: true
hitl: false
risk: low
---

# Une phrase joyeuse à chaque case cochée

## Description

Chaque fois que l'utilisateur coche une case sur Today, une bulle affiche 1,8 s une des dix phrases validées, jamais deux fois la même d'affilée. Elle avance la sensation d'encouragement qui soutient OKR-1 et OKR-2.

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

## Invariants & Boundaries

- Binding invariants : `INV-3` (hors-ligne), `INV-4` (accessibilité : contraste AA de la bulle), `INV-6` (aucune série, score ni rouge).
- Must not change : l'ordre des éléments, les règles V1 de Today, l'anneau n/total et l'état coché.
- Hors périmètre : bandeau, confettis, retour haptique, tout message sur le passé.

## Verification

| Case / ID | Input / Condition | Expected Observable Output | Check Method |
| --- | --- | --- | --- |
| E02-REQ-01 | Today à 3 cases, cocher une | Une bulle visible | Test d'interface |
| E02-REQ-02 | Cocher puis décocher | Aucune nouvelle bulle à la décoche | Test d'interface |
| E02-REQ-03 | 200 coches avec un tirage simulé | Chaque texte fait partie des dix phrases ; les dix sortent | Test unitaire |
| E02-REQ-04 | 200 coches consécutives | Jamais deux phrases identiques d'affilée | Test unitaire |
| E02-REQ-05 | Coche, horloge avancée de 1,8 s | Bulle retirée | Test avec horloge simulée |
| E02-REQ-06 | Deux coches à 1 s d'écart | Une seule bulle, nouvelle phrase, retirée 1,8 s après la seconde | Test avec horloge simulée |
| E02-REQ-07 | Inspection de la bulle | `aria-live="polite"`, focus inchangé | Test d'interface |
| E02-REQ-08 | Réseau coupé, cocher | Bulle affichée, zéro requête réseau | Script Playwright |
| E02-REQ-09 | `prefers-reduced-motion: reduce`, cocher | Bulle affichée 1,8 s, aucune transition ni animation | Script Playwright |
| INV-4 | Bulle en clair et en sombre | Contraste AA du texte sur fond | Script de contraste existant |
| INV-6 | Lecture des dix phrases | Aucun « hier », « série », « retard », ni score | Test unitaire |

Verify : sur Today avec cinq cases, cocher une case affiche une phrase joyeuse pendant 1,8 s, décocher n'affiche rien, et cocher dix fois de suite ne répète jamais la même phrase, même hors-ligne.

## References

- parent — `_bmad-output/initiative-daybyday-v2/tickets/epic-today-encourageant/epic-today-encourageant.md`, section Requirements
- design — `_bmad-output/design-system/DESIGN.md` (Bulle d'encouragement), `_bmad-output/design-system/EXPERIENCE.md#voice-and-tone`, `_bmad-output/design-system/EXPERIENCE.md#accessibility-floor`
- architecture — `_bmad-output/arch-daybyday-v2/arch-daybyday-v2.md` (AD-1, AD-9)

## Notes

- Assumption : le tirage compare avec la dernière phrase affichée depuis l'ouverture ; rien n'est conservé entre deux ouvertures.
- Assumption : le retour haptique de la coche reste hors de cette story. À confirmer.
- Assumption : la bulle reste 1,8 s même avec mouvement réduit, sans animation. À confirmer.
