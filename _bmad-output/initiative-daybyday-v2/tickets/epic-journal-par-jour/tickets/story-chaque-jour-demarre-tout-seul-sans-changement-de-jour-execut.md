---
id: 2
type: story
title: "Chaque jour démarre tout seul, sans changement de jour exécuté"
parent: epic-journal-par-jour
covers: [E03-REQ-26, E03-REQ-27, E03-REQ-28, E03-REQ-29, E03-REQ-30, E03-REQ-31, E03-REQ-32, E03-REQ-33, E03-REQ-34, E03-REQ-35, E03-REQ-36, E03-REQ-37]
invariants: [INV-1, INV-2, INV-3]
context: [_bmad-output/arch-daybyday-v2/arch-daybyday-v2.md, _bmad-output/design-system/EXPERIENCE.md, daybyday-web/src/app/core/services/day-by-day-store.service.ts, daybyday-web/src/app/features/today/today.component.ts]
after: [1]
refined: true
hitl: false
risk: high
---

# Chaque jour démarre tout seul, sans changement de jour exécuté

## Description

À chaque nouvelle date, les habitudes du jour apparaissent une seule fois dans Today, et le Backlog est calculé depuis le journal : une Task cochée un jour passé disparaît, les habitudes restent. Rien n'est plus exécuté au changement de jour, donc deux appareils ouverts dans un ordre quelconque donnent le même résultat.

## Requirements

- **E03-REQ-26 — Habitudes du jour :** WHEN l'app s'ouvre ou que la date change, le store shall créer l'entrée d'aujourd'hui de chaque habitude non supprimée prévue ce jour de la semaine.
- **E03-REQ-27 — Entrée neuve :** Le store shall créer chaque habitude du jour non cochée et non ajoutée.
- **E03-REQ-28 — Idempotence :** WHEN la création des habitudes s'exécute plusieurs fois le même jour, le store shall ne créer aucun doublon et ne modifier aucune entrée existante.
- **E03-REQ-29 — Contenu déterministe :** Le store shall dater updatedAt de chaque habitude du jour créée automatiquement au début du jour à Paris, pour qu'une action de l'utilisateur l'emporte.
- **E03-REQ-30 — Retrait respecté :** IF l'entrée d'aujourd'hui d'une habitude est marquée supprimée, THEN le store shall ne pas la recréer.
- **E03-REQ-31 — Pas de rattrapage :** Le store shall ne créer aucune entrée pour une date passée.
- **E03-REQ-32 — Aucun changement de jour exécuté :** WHEN la date change, le store shall ne modifier ni supprimer aucun élément ni aucune entrée existants.
- **E03-REQ-33 — Date changée à l'écran :** WHEN la date de Paris change pendant que l'app est ouverte, Today shall afficher les entrées de la nouvelle date.
- **E03-REQ-34 — Task faite :** Le Backlog shall exclure toute Task ayant une entrée cochée, non supprimée, datée avant aujourd'hui.
- **E03-REQ-35 — Habit permanente :** Le Backlog shall conserver toute habitude non supprimée, quelles que soient ses entrées passées.
- **E03-REQ-36 — Task faite aujourd'hui :** Le Backlog shall garder une Task cochée aujourd'hui jusqu'au lendemain.
- **E03-REQ-37 — Task non cochée :** Le Backlog shall conserver toute Task non cochée dans les Today passés.

## Invariants & Boundaries

- Binding invariants : `INV-1` (Today du jour), `INV-2` (ordre : habitudes du jour d'abord, dans l'ordre du Backlog), `INV-3` (hors-ligne).
- Must not change : l'aspect et les textes de Today et Backlog ; les règles de contenu de la V1 (Task faite disparaît du Backlog le lendemain, Habit jamais).
- Hors périmètre : purge d'un an, parité complète avec la V1 sur les scénarios longs (story 3), synchronisation.

## Verification

| Case / ID | Input / Condition | Expected Observable Output | Check Method |
| --- | --- | --- | --- |
| E03-REQ-26, 27 | Habitudes lun+jeu et mar ; ouverture un lundi | Entrée du lundi seulement pour la première, non cochée, `added` faux | Test unitaire avec horloge injectée |
| E03-REQ-28 | Ouverture trois fois le même lundi, avec la case cochée entre deux | Une entrée par habitude ; la case cochée reste cochée | Test unitaire |
| E03-REQ-29 | Deux magasins vides créent l'entrée du même jour, puis une coche sur l'un, fusion simulée par « dernier écrit gagne » | Entrées identiques à la création ; la coche l'emporte | Test unitaire à deux instances |
| E03-REQ-30 | Habitude retirée de Today, puis réouverture ou changement de date aller-retour | Aucune entrée recréée | Test négatif |
| E03-REQ-26 | Habitude supprimée ; habitude créée aujourd'hui pour un autre jour | Aucune entrée créée | Test unitaire |
| E03-REQ-31 | Dernière ouverture il y a 5 jours | Aucune entrée pour les 4 jours intermédiaires | Test unitaire |
| E03-REQ-32 | Changement de date avec Tasks cochées et non cochées | Éléments et entrées existants strictement inchangés (comparaison avant/après) | Test unitaire |
| E03-REQ-33 | App ouverte, horloge passe minuit de Paris, puis retour au premier plan | Today affiche les entrées de la nouvelle date, aucune de la veille | Test d'interface avec horloge et événement `visibilitychange` |
| E03-REQ-34 | Task cochée hier, ouverture aujourd'hui | Absente du Backlog | Test unitaire |
| E03-REQ-35 | Habit cochée plusieurs jours passés | Toujours dans le Backlog | Test unitaire |
| E03-REQ-36 | Task cochée aujourd'hui | Toujours dans le Backlog aujourd'hui, absente demain | Test unitaire à deux dates |
| E03-REQ-37 | Task ajoutée à Today hier, non cochée | Dans le Backlog aujourd'hui, absente de Today | Test unitaire |

Verify : avec une date simulée, cocher une Task et une Habit un lundi ; le mardi, la Task a disparu du Backlog, l'Habit reste et est décochée dans Today ; ouvrir l'app deux fois de plus ne change rien ; hors-ligne, tout fonctionne.

## References

- parent — `_bmad-output/initiative-daybyday-v2/tickets/epic-journal-par-jour/epic-journal-par-jour.md`, sections Requirements et Notes
- architecture — `_bmad-output/arch-daybyday-v2/arch-daybyday-v2.md` (AD-2, AD-3)
- design — `_bmad-output/design-system/EXPERIENCE.md#state-patterns`

## Notes

- Assumption : le changement de date à l'écran se déclenche au retour au premier plan et par un minuteur jusqu'à minuit de Paris (E03-REQ-33) ; à confirmer par le créateur (voir l'epic).
- Assumption : l'étiquette de date de Today (`dateLabel`) suit la date de Paris et se met à jour avec elle.
- Risque élevé : décalage d'un jour possible au changement d'heure ; vérification au-delà des critères : parcourir les deux dimanches de changement d'heure avec l'horloge injectée.
- 3.1 livrée : backlog() = tous les éléments non supprimés ; aucune habitude créée ni date rafraîchie hors action (todayKey recalculé dans beginAction du store) ; les marqueurs de migration (added=false, deletedAt) doivent être respectés par la création du jour (REQ-30) ; migration datée à currentDayKey V1, Today vide si ce jour est passé.
