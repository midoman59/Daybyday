---
id: 2
type: story
title: "La journée se termine sur un bandeau et des confettis"
parent: epic-today-encourageant
covers: [E02-REQ-10, E02-REQ-11, E02-REQ-12, E02-REQ-13, E02-REQ-14, E02-REQ-15]
okrs: [OKR-1, OKR-2]
invariants: [INV-1, INV-3, INV-4, INV-5, INV-6]
context: [_bmad-output/design-system/DESIGN.md, _bmad-output/design-system/EXPERIENCE.md, daybyday-web/src/app/features/today/today.component.ts, daybyday-web/src/app/features/today/today.component.html]
after: [1]
refined: true
hitl: false
risk: low
---

# La journée se termine sur un bandeau et des confettis

## Description

Quand toutes les cases de Today sont cochées, le bandeau « Journée terminée — bravo ! » s'affiche et des confettis tombent environ 3 s, sauf mouvement réduit où seul le bandeau reste. La journée se termine sur une fête, ce qui soutient OKR-1 et OKR-2.

## Requirements

- **E02-REQ-10 — Bandeau de fin de journée :** WHILE Today contient au moins une case et que toutes sont cochées, Today shall afficher le bandeau « Journée terminée — bravo ! ».
- **E02-REQ-11 — Confettis :** WHEN l'utilisateur coche la dernière case non cochée, Today shall lancer des confettis pendant environ 3 s.
- **E02-REQ-12 — Mouvement réduit :** IF le système demande un mouvement réduit, THEN Today shall afficher le bandeau sans lancer de confettis.
- **E02-REQ-13 — Décoche :** WHEN l'utilisateur décoche une case alors que le bandeau est affiché, Today shall retirer le bandeau et arrêter les confettis.
- **E02-REQ-14 — Confettis inertes :** Today shall laisser tous les contrôles touchables et lisibles pendant les confettis.
- **E02-REQ-15 — Bandeau annoncé :** WHEN le bandeau apparaît, Today shall l'annoncer en `role="status"` sans déplacer le focus.

## Invariants & Boundaries

- Binding invariants : `INV-1` (Today du jour : seule la date courante compte), `INV-3` (hors-ligne), `INV-4` (accessibilité), `INV-5` (mouvement réduit), `INV-6` (aucune série, score ni rouge).
- Must not change : l'anneau n/total, l'ordre des éléments, la bulle de la story 1, les règles V1 de Today.
- Hors périmètre : toute dépendance au journal (lot 3), les messages sur le passé, l'écran Suivi.

## Verification

| Case / ID | Input / Condition | Expected Observable Output | Check Method |
| --- | --- | --- | --- |
| E02-REQ-10 | Today à 3 cases, toutes cochées | Bandeau « Journée terminée — bravo ! » sous la tuile héros | Test d'interface |
| E02-REQ-10 | Today vide (0 case) | Aucun bandeau | Test d'interface |
| E02-REQ-10 | Rechargement avec toutes les cases cochées | Bandeau affiché, sans confettis | Test d'interface |
| E02-REQ-11 | Cocher la dernière case | Confettis visibles puis retirés après environ 3 s | Test avec horloge simulée |
| E02-REQ-11 | Cocher une case sur deux restantes | Aucun confetti | Test d'interface |
| E02-REQ-12 / INV-5 | `prefers-reduced-motion: reduce`, cocher la dernière case | Bandeau présent, zéro confetti | Script Playwright |
| E02-REQ-13 | Décocher une case, bandeau affiché | Bandeau retiré, confettis arrêtés | Test d'interface |
| E02-REQ-14 / INV-4 | Pendant les confettis, 360 px | Boutons et cases touchables, texte lisible | Script Playwright |
| E02-REQ-15 | Apparition du bandeau | `role="status"`, focus inchangé | Test d'interface |
| INV-3 | Réseau coupé, cocher la dernière case | Bandeau et confettis affichés | Script Playwright |
| INV-4 | Bandeau en clair et en sombre | Contraste AA du texte sur fond | Script de contraste existant |
| INV-6 | Bandeau affiché | Aucun score, série ni rouge | Capture d'écran |

Verify : sur Today avec trois cases, cocher la dernière affiche le bandeau et des confettis d'environ 3 s, décocher retire le bandeau ; avec mouvement réduit activé sur le téléphone, le bandeau s'affiche sans confetti.

## References

- parent — `_bmad-output/initiative-daybyday-v2/tickets/epic-today-encourageant/epic-today-encourageant.md`, section Requirements
- design — `_bmad-output/design-system/DESIGN.md` (Bandeau de fin de journée, Motion), `_bmad-output/design-system/EXPERIENCE.md#accessibility-floor`
- architecture — `_bmad-output/arch-daybyday-v2/arch-daybyday-v2.md` (AD-1, AD-9)

## Notes

- Source conflict : `EXPERIENCE.md#state-patterns`, ligne « Tout est fait », exclut confettis et félicitations ; cette story suit `DESIGN.md` et le flow 5. Ligne à corriger par Sally.
- Assumption : le bandeau reste tant que toutes les cases sont cochées, même à la réouverture ; les confettis ne partent qu'à la coche. À confirmer.
- Assumption : décocher puis recocher la dernière case relance les confettis. À confirmer.
- Assumption : à la dernière case, la bulle de la story 1 et le bandeau s'affichent ensemble. À confirmer.
