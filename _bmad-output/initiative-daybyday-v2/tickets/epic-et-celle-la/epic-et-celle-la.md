---
tracker_id: ""
type: epic
title: "Tuile « Et celle-là ? »"
parent: initiative-daybyday-v2
covers: [E05]
okrs: []
invariants: [INV-1, INV-2, INV-3, INV-4, INV-6]
sources:
  - _bmad-output/initiative-daybyday-v2/initiative-daybyday-v2.md
companions:
  - _bmad-output/design-system/DESIGN.md
  - _bmad-output/design-system/EXPERIENCE.md
  - _bmad-output/arch-daybyday-v2/arch-daybyday-v2.md
  - _bmad-output/design-system/.working/screens-2.html
after:
  - epic-journal-par-jour
  - epic-nouvelle-charte
  - epic-suivi
refined: true
risk: medium
---

# Tuile « Et celle-là ? »

## Description

Chaque jour, une vieille idée du Backlog est proposée avec trois choix : Aujourd'hui, Garder, Jeter.

## Outcome

Le Backlog reste vivant parce qu'une vieille idée par jour est tranchée sans corvée de tri.

## Invariants

- **INV-1 — binding :** Today shall afficher uniquement les éléments de la date courante (Europe/Paris), sans élément d'un autre jour.
- **INV-2 — binding :** L'app shall conserver l'ordre de création des éléments de l'utilisateur, sans tri automatique.
- **INV-3 — binding :** L'app shall permettre d'ajouter, cocher et retirer des éléments sans réseau.
- **INV-4 — binding :** Chaque écran shall respecter les contrastes WCAG AA et des cibles tactiles d'au moins 44 × 44 px.
- **INV-6 — binding :** L'app shall ne jamais afficher de série (streak), de score ni de rouge d'échec.

## Requirements

Choix de l'idée du jour (AD-9) :

- **E05-REQ-01 — Tâches seulement :** La tuile shall ne proposer que des Tasks, jamais une Habit.
- **E05-REQ-02 — Hors de Today :** La tuile shall ne pas proposer une Task qui a déjà une ligne non supprimée dans Today aujourd'hui.
- **E05-REQ-03 — Vieille idée :** La tuile shall ne proposer qu'une Task du Backlog affiché, créée il y a au moins 7 jours à Paris.
- **E05-REQ-04 — Même choix partout :** Pour une même date et un même Backlog, la tuile shall proposer la même Task sur tout appareil, quel que soit l'ordre de lecture.
- **E05-REQ-05 — Date de Paris :** La tuile shall déterminer la date du choix en Europe/Paris, quel que soit le fuseau de l'appareil.
- **E05-REQ-06 — Choix varié :** Sur 30 dates consécutives avec dix candidates, la tuile shall proposer au moins cinq Tasks différentes.
- **E05-REQ-07 — Candidate disparue :** IF la Task proposée cesse d'être candidate sans action sur la tuile, THEN Today shall proposer la candidate suivante dans l'ordre du choix.
- **E05-REQ-08 — Aucune candidate :** IF aucune Task n'est candidate, THEN Today shall n'afficher ni tuile ni texte à sa place.
- **E05-REQ-09 — Une par jour :** Today shall afficher au plus une tuile « Et celle-là ? » par date.

La tuile et l'action « Aujourd'hui » (DESIGN : Tuile « Et celle-là ? ») :

- **E05-REQ-10 — Contenu :** La tuile shall afficher l'icône `lightbulb`, le libellé « Et celle-là ? », le nom de la Task, son ancienneté et les actions.
- **E05-REQ-11 — Ancienneté :** La tuile shall formuler l'ancienneté en jours, semaines ou mois, comme « Dans le backlog depuis 7 semaines. », sans mot de retard.
- **E05-REQ-12 — Emplacement :** La tuile shall s'afficher sur Today seulement, sur deux colonnes, entre la liste du jour et les tuiles d'action.
- **E05-REQ-13 — Aujourd'hui :** WHEN l'utilisateur touche « Aujourd'hui », le store shall ajouter la Task en fin de Today, non cochée.
- **E05-REQ-14 — Enregistrement :** WHEN l'utilisateur touche une action de la tuile, le store shall enregistrer la date, la Task, l'action, updatedAt et deviceId.
- **E05-REQ-15 — Un enregistrement par date :** Le store shall conserver au plus un enregistrement de la tuile par date.
- **E05-REQ-16 — Disparue jusqu'au lendemain :** IF un enregistrement existe pour la date du jour, THEN Today shall n'afficher aucune tuile, même après rechargement.
- **E05-REQ-17 — Annonce :** WHEN l'utilisateur touche « Aujourd'hui », Today shall annoncer « Ajoutée à Today. » en `aria-live="polite"` sans déplacer le focus.
- **E05-REQ-18 — Journal existant :** IF le journal enregistré n'a aucun enregistrement de la tuile, THEN le store shall le lire comme vide et garder tous ses éléments et entrées.
- **E05-REQ-19 — Changement de jour :** WHEN la date de Paris change pendant que Today est ouvert, la tuile shall se recalculer pour la nouvelle date.
- **E05-REQ-20 — Calcul local :** La tuile shall calculer son choix sur l'appareil, sans requête réseau.
- **E05-REQ-21 — Cibles et contraste :** Chaque action de la tuile shall mesurer au moins 44 × 44 px et atteindre le contraste WCAG AA, en clair et en sombre.

« Garder » et « Jeter » :

- **E05-REQ-22 — Garder :** WHEN l'utilisateur touche « Garder », la tuile shall exclure cette Task des propositions pendant 30 jours.
- **E05-REQ-23 — Fin de garde :** WHEN 30 jours se sont écoulés depuis « Garder », la Task shall redevenir candidate.
- **E05-REQ-24 — Garder sans déplacer :** WHEN l'utilisateur touche « Garder », le Backlog shall conserver la Task à sa place.
- **E05-REQ-25 — Jeter :** WHEN l'utilisateur touche « Jeter », le store shall marquer la Task supprimée et la retirer du Backlog et de Today.
- **E05-REQ-26 — Historique conservé :** WHEN l'utilisateur touche « Jeter », le store shall conserver les entrées des jours passés de la Task.
- **E05-REQ-27 — Annonces :** WHEN l'utilisateur touche « Garder » ou « Jeter », Today shall annoncer « On la garde. » ou « Jetée. » en `aria-live="polite"`.
- **E05-REQ-28 — Ordre du Backlog :** Aucune action de la tuile shall changer l'ordre des autres éléments du Backlog.
- **E05-REQ-29 — Purge :** WHEN l'app s'ouvre, le store shall supprimer les enregistrements de la tuile datés de plus d'un an.

## Story Coverage Matrix

| Story | Chunky Vertical Slice | Requirements Covered | Binding Invariants | OKRs Moved |
| --- | --- | --- | --- | --- |
| **1** | Une vieille idée m'est proposée chaque jour : choix déterministe, enregistrement de la tuile dans le journal, tuile de Today et action « Aujourd'hui » | E05-REQ-01 à E05-REQ-21 | INV-1, INV-3, INV-4, INV-6 | — |
| **2** | Je garde ou je jette l'idée du jour : « Garder » 30 jours, « Jeter » avec marqueur, annonces, ordre intact, purge d'un an | E05-REQ-22 à E05-REQ-29 | INV-2, INV-3, INV-4 | — |

## Done when

- Pour une date donnée, deux stores avec le même Backlog proposent la même Task, jamais une Habit, une Task déjà dans Today ni une Task de moins de 7 jours (E05-REQ-01 à 05).
- La tuile affiche une seule idée par jour, disparaît après une action et ne revient pas avant le lendemain, même après rechargement (E05-REQ-09, 14 à 16).
- « Aujourd'hui », « Garder » et « Jeter » modifient la liste comme décrit dans `EXPERIENCE.md`, sans changer l'ordre du Backlog (E05-REQ-13, 22 à 26, 28, INV-2).
- Un journal sans enregistrements de la tuile s'ouvre comme avant et le choix fonctionne hors-ligne (E05-REQ-18, 20, INV-3).
- Aucune formulation de retard, de série ni de rouge, et les actions mesurent au moins 44 px (E05-REQ-11, 21, INV-4, INV-6).

## Boundaries

- Non-goal : Pas de tri ni de reclassement du Backlog ; pas d'archivage « Un jour ».
- Non-goal : Aucune tuile sur d'autres écrans que Today ; pas de réglage de la durée de « Garder » ; pas d'annulation d'une action.
- Non-goal : Pas de synchronisation (lot 6) ; le lot 6 devra transporter les enregistrements de la tuile (voir Notes).
- Touch point : journal `daybyday.v2`, modèle des données et purge ; owner : epic-journal-par-jour, étendu ici d'une liste d'enregistrements optionnelle, rétrocompatible.
- Touch point : Today et sa tuile « Depuis le backlog » ; owner : epic-nouvelle-charte, la nouvelle tuile s'y ajoute.
- Touch point : `day-by-day-store.service.ts`, aussi touché par epic-suivi (lecture par date) ; d'où `after` epic-suivi.

## References

- parent — `_bmad-output/initiative-daybyday-v2/initiative-daybyday-v2.md`, capacité E05
- design — `_bmad-output/design-system/DESIGN.md` (Tuile « Et celle-là ? »), `_bmad-output/design-system/EXPERIENCE.md` (Information Architecture, Voice and Tone, State Patterns)
- design — `_bmad-output/design-system/.working/screens-2.html` (tuile `#again`)
- architecture — `_bmad-output/arch-daybyday-v2/arch-daybyday-v2.md` (AD-2, AD-3, AD-9, décision différée « Garder »)
- brief — `_bmad-output/brief-daybyday-v2/brief-daybyday-v2.md` (tuile retenue)

## Notes

- Assumption (2026-12-11) : pas d'offre Sally ni Winston ; la maquette et AD-9 posent la tuile, et l'enjeu est personnel. Le modèle des enregistrements étend AD-3 : à confirmer par le créateur, ou par Winston dans une nouvelle conversation si le doute persiste.
- Assumption : découpage en deux stories construites en file : l'idée du jour avec « Aujourd'hui » d'abord, « Garder » et « Jeter » ensuite. Livrées ensemble ; entre les deux, la tuile n'affiche que « Aujourd'hui ». À confirmer.
- Assumption : décision différée de l'architecture (« repousser de combien de jours ») : « Garder » repousse de 30 jours, une constante de code, sans réglage. À confirmer.
- Assumption : une idée est « vieille » à partir de 7 jours dans le Backlog (date de création à Paris, jusqu'à aujourd'hui), constante de code. Sans Task assez vieille, pas de tuile. À confirmer.
- Assumption : seules les Tasks sont proposées ; une Habit revient d'elle-même dans Today et n'est pas une « idée » à trancher.
- Assumption : le choix est la Task candidate dont l'empreinte de (date, identifiant) est la plus petite, avec l'algorithme FNV-1a 32 bits, identique sur tout appareil (pas `Math.random`). Le choix ne dépend donc ni de l'ordre ni du nombre de candidates, et reste stable si une autre Task arrive ou part.
- Assumption : la tuile est écartée par un enregistrement de la date dans le journal (une liste facultative `date, itemId, action, updatedAt, deviceId`, un par date, dernier écrit gagne comme AD-2), pas par un champ sur l'élément. « Garder » se lit dans ces enregistrements. Sans lui, écarter une idée ferait apparaître une autre idée le même jour.
- Assumption : si la Task proposée quitte les candidates sans passer par la tuile (ajoutée à Today depuis « Depuis le backlog », supprimée dans un autre onglet), la tuile propose la suivante : aucun enregistrement n'a été écrit pour la date.
- Assumption : « Jeter » supprime tout de suite, sans feuille de confirmation (le bouton est une pilule neutre, la maquette annonce « Jetée »), sans annulation. La feuille de confirmation reste réservée à la suppression depuis le Backlog. À confirmer.
- Assumption : les annonces reprennent la maquette (« Ajoutée à Today. », « On la garde. », « Jetée. »), en texte annoncé et affiché brièvement ; la forme visuelle de l'annonce reste à la story.
- Assumption : l'ancienneté se formule en jours sous 14 jours, en semaines jusqu'à environ 2 mois, en mois ensuite ; la formulation exacte reste à la story.
- Assumption : la purge d'un an des enregistrements suit celle de E03 ; leur volume (un par jour au plus) est négligeable devant les 2 Mo de E03-REQ-43.
- Parked : le lot 6 devra transporter les enregistrements de la tuile et garder le même choix sur trois appareils (même Backlog, mêmes enregistrements) ; à reporter dans `deferred-work.md` par la prochaine story.
