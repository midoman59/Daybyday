---
id: 2
type: story
title: "Je garde ou je jette l'idée du jour"
parent: epic-et-celle-la
covers: [E05-REQ-22, E05-REQ-23, E05-REQ-24, E05-REQ-25, E05-REQ-26, E05-REQ-27, E05-REQ-28, E05-REQ-29]
invariants: [INV-2, INV-3, INV-4]
context: [_bmad-output/design-system/DESIGN.md, _bmad-output/design-system/EXPERIENCE.md, daybyday-web/src/app/core/services/day-by-day-store.service.ts, daybyday-web/src/app/core/services/journal-purge.ts, daybyday-web/src/app/features/today/today.component.html]
after: [1]
refined: true
hitl: false
risk: medium
---

# Je garde ou je jette l'idée du jour

## Description

« Garder » repousse l'idée du jour de 30 jours sans toucher à l'ordre du Backlog, « Jeter » la supprime avec un marqueur, et les enregistrements de la tuile sont purgés après un an.

## Requirements

- **E05-REQ-22 — Garder :** WHEN l'utilisateur touche « Garder », la tuile shall exclure cette Task des propositions pendant 30 jours.
- **E05-REQ-23 — Fin de garde :** WHEN 30 jours se sont écoulés depuis « Garder », la Task shall redevenir candidate.
- **E05-REQ-24 — Garder sans déplacer :** WHEN l'utilisateur touche « Garder », le Backlog shall conserver la Task à sa place.
- **E05-REQ-25 — Jeter :** WHEN l'utilisateur touche « Jeter », le store shall marquer la Task supprimée et la retirer du Backlog et de Today.
- **E05-REQ-26 — Historique conservé :** WHEN l'utilisateur touche « Jeter », le store shall conserver les entrées des jours passés de la Task.
- **E05-REQ-27 — Annonces :** WHEN l'utilisateur touche « Garder » ou « Jeter », Today shall annoncer « On la garde. » ou « Jetée. » en `aria-live="polite"`.
- **E05-REQ-28 — Ordre du Backlog :** Aucune action de la tuile shall changer l'ordre des autres éléments du Backlog.
- **E05-REQ-29 — Purge :** WHEN l'app s'ouvre, le store shall supprimer les enregistrements de la tuile datés de plus d'un an.

## Invariants & Boundaries

- Binding invariants : `INV-2` (aucun tri, ordre de création), `INV-3` (hors-ligne), `INV-4` (cibles 44 px, contrastes AA).
- Must not change : « Aujourd'hui », le choix de l'idée et l'enregistrement de la story 1 ; la confirmation de suppression du Backlog (réservée au Backlog) ; les entrées des jours passés.
- Hors périmètre : réglage de la durée de « Garder », annulation d'une action, synchronisation des enregistrements (lot 6).

## Verification

| Case / ID | Input / Condition | Expected Observable Output | Check Method |
| --- | --- | --- | --- |
| E05-REQ-22, 23 | « Garder » le jour D ; propositions aux jours D+1, D+29 et D+30 | La Task n'est pas proposée de D à D+29, elle redevient candidate à D+30 | Test unitaire avec horloge |
| E05-REQ-24, 28 | Backlog de test de cinq éléments, « Garder » puis « Jeter » sur des Tasks de rangs différents | Ordre des autres éléments identique ; la Task gardée reste à sa place | Test unitaire sur l'ordre |
| E05-REQ-25, 26 | « Jeter » une Task avec entrées cochées il y a 5 et 40 jours et une ligne dans Today | Task et ligne d'aujourd'hui marquées supprimées ; sortie du Backlog et de Today ; entrées passées conservées | Test unitaire sur le journal |
| E05-REQ-27 | « Garder », puis « Jeter » un autre jour | Annonces « On la garde. » et « Jetée. » en région `aria-live="polite"`, focus inchangé | Test de composant |
| E05-REQ-29 | Enregistrements datés de 364 et de 366 jours à l'ouverture | Seul celui de 366 jours est supprimé ; Backlog et Today inchangés | Test unitaire avec horloge |
| E05-REQ-16 et E05-REQ-21, rejoués avec Garder et Jeter | Après chaque action, recharger l'app le même jour | Aucune tuile (REQ-16 de la story 1) ; hors-ligne et cibles de 44 px, contrastes AA | Test de composant, test de mise en page |

Verify : toucher « Garder » : la tâche reste à sa place dans le Backlog et n'est plus proposée pendant 30 jours ; toucher « Jeter » : elle quitte le Backlog et Today, son historique reste, et la tuile disparaît jusqu'au lendemain.

## References

- parent — `_bmad-output/initiative-daybyday-v2/tickets/epic-et-celle-la/epic-et-celle-la.md`, sections Requirements et Notes
- design — `_bmad-output/design-system/DESIGN.md` (Tuile « Et celle-là ? »)
- design — `_bmad-output/design-system/EXPERIENCE.md` (Information Architecture, State Patterns, Voice and Tone)
- architecture — `_bmad-output/arch-daybyday-v2/arch-daybyday-v2.md` (AD-2, AD-9, décision différée « Garder »)
- story — `_bmad-output/initiative-daybyday-v2/tickets/epic-journal-par-jour/tickets/story-un-an-de-journal-sans-regression-ni-derive.md` (purge d'un an)

## Notes

- Assumption : « Garder » dure 30 jours, constante de code ; « Jeter » ne demande pas de confirmation ; l'une et l'autre sont définitives (pas d'annulation). À confirmer avec l'epic.
- Assumption : « Jeter » réutilise la suppression existante du Backlog (marqueur, ligne d'aujourd'hui retirée, historique gardé), sans sa feuille de confirmation.
- Assumption : la durée de « Garder » se lit dans l'enregistrement de la tuile (« garder », date) et non dans un champ de l'élément ; l'élément reste inchangé.
- Risque moyen : « Jeter » est irréversible et la purge est nouvelle. Contrôle au-delà des critères : une Task jetée puis la copie du journal rouverte ne ressuscite pas, et la purge ne retire jamais un enregistrement de moins d'un an.
