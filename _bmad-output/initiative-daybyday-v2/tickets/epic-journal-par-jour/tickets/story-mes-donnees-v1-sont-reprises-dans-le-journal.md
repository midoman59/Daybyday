---
id: 1
type: story
title: "Mes données V1 sont reprises dans le journal"
parent: epic-journal-par-jour
covers: [E03-REQ-01, E03-REQ-02, E03-REQ-03, E03-REQ-04, E03-REQ-05, E03-REQ-06, E03-REQ-07, E03-REQ-08, E03-REQ-09, E03-REQ-10, E03-REQ-11, E03-REQ-12, E03-REQ-13, E03-REQ-14, E03-REQ-15, E03-REQ-16, E03-REQ-17, E03-REQ-18, E03-REQ-19, E03-REQ-20, E03-REQ-21, E03-REQ-22, E03-REQ-23, E03-REQ-24, E03-REQ-25]
invariants: [INV-1, INV-2, INV-3]
context: [_bmad-output/arch-daybyday-v2/arch-daybyday-v2.md, _bmad-output/design-system/EXPERIENCE.md, daybyday-web/src/app/core/models/item.model.ts, daybyday-web/src/app/core/services/day-by-day-store.service.ts]
after: []
refined: true
hitl: false
risk: high
---

# Mes données V1 sont reprises dans le journal

## Description

À la première ouverture en V2, mes éléments et mon Today V1 sont repris dans le journal par jour sans rien perdre, et Today et Backlog lisent ce journal à la date du jour à Paris. Toutes les actions de la V1 écrivent dans le journal ; le calcul des jours suivants est la story suivante.

## Requirements

- **E03-REQ-01 — Entrée de journal :** Le store shall identifier chaque entrée de journal par la paire (date, itemId) et lui associer done, added, updatedAt, deviceId et deletedAt facultatif.
- **E03-REQ-02 — Éléments datés :** Le store shall associer à chaque élément updatedAt, deviceId et deletedAt facultatif, en plus des champs de la V1.
- **E03-REQ-03 — Date de Paris :** Le store shall calculer la date du jour et le jour de la semaine en Europe/Paris, quel que soit le fuseau de l'appareil.
- **E03-REQ-04 — Stockage hors-ligne :** Le store shall lire et écrire le journal dans le stockage local de l'appareil, sans requête réseau.
- **E03-REQ-05 — Identifiant d'appareil :** WHEN l'app démarre sans identifiant d'appareil, le store shall en générer un et le conserver pour toutes ses écritures.
- **E03-REQ-06 — Éléments migrés :** WHEN l'app démarre avec `daybyday.state` et sans données V2, elle shall reprendre chaque élément V1 avec updatedAt égal à createdAt.
- **E03-REQ-07 — Today migré :** WHEN la migration s'exécute, elle shall créer une entrée de journal à la date `currentDayKey` pour chaque entrée du Today V1, avec le même état coché.
- **E03-REQ-08 — Ordre migré :** La migration shall conserver l'ordre du Backlog V1 et l'ordre du Today V1.
- **E03-REQ-09 — Habitude retirée :** WHEN une habitude prévue le jour `currentDayKey` n'a pas d'entrée dans le Today V1, la migration shall écrire pour ce jour une entrée marquée supprimée.
- **E03-REQ-10 — Sauvegarde V1 :** L'app shall laisser `daybyday.state` identique avant et après la migration, sans l'écrire ni le supprimer.
- **E03-REQ-11 — Migration unique :** WHEN des données V2 existent, l'app shall ignorer `daybyday.state` et ne modifier aucune donnée V2.
- **E03-REQ-12 — V1 illisible :** IF `daybyday.state` n'est pas un JSON lisible, THEN l'app shall démarrer avec un journal vide et laisser `daybyday.state` intact.
- **E03-REQ-13 — Écriture refusée :** IF l'écriture des données V2 échoue pendant la migration, THEN l'app shall laisser `daybyday.state` intact et retenter la migration au lancement suivant.
- **E03-REQ-14 — Today du jour :** Today shall afficher uniquement les entrées non supprimées dont la date est celle du jour à Paris.
- **E03-REQ-15 — Ordre de Today :** Today shall lister d'abord les habitudes créées automatiquement, dans l'ordre du Backlog, puis les éléments ajoutés, dans l'ordre d'ajout.
- **E03-REQ-16 — Rang stable :** Le store shall enregistrer l'instant d'ajout de chaque entrée ajoutée et trier Today avec lui, jamais avec updatedAt.
- **E03-REQ-17 — Ajout à Today :** WHEN l'utilisateur ajoute un élément à Today, le store shall créer l'entrée du jour, non cochée, en fin de Today.
- **E03-REQ-18 — Pas de doublon :** IF l'élément a déjà une entrée non supprimée aujourd'hui, THEN le store shall ne créer aucune seconde entrée.
- **E03-REQ-19 — Coche :** WHEN l'utilisateur coche ou décoche une ligne de Today, le store shall inverser done et mettre à jour updatedAt et deviceId.
- **E03-REQ-20 — Retrait de Today :** WHEN l'utilisateur retire une ligne de Today, le store shall marquer son entrée supprimée et garder l'élément dans le Backlog.
- **E03-REQ-21 — Suppression d'élément :** WHEN l'utilisateur supprime un élément du Backlog, le store shall marquer l'élément supprimé et l'entrée d'aujourd'hui supprimée.
- **E03-REQ-22 — Historique conservé :** Le store shall conserver les entrées des jours passés d'un élément supprimé.
- **E03-REQ-23 — Création :** WHEN l'utilisateur crée une Task, ou une Habit prévue aujourd'hui, depuis Today ou le Backlog, le store shall l'ajouter en fin de Backlog et la Task créée depuis Today à Today.
- **E03-REQ-24 — Habitude modifiée :** WHEN l'utilisateur change les jours d'une habitude, le store shall ajouter ou retirer son entrée d'aujourd'hui selon que le jour de la semaine est prévu.
- **E03-REQ-25 — Ordre du Backlog :** Le Backlog shall lister les éléments dans l'ordre de création, sans tri automatique.

## Invariants & Boundaries

- Binding invariants : `INV-1` (Today du jour), `INV-2` (aucun tri, ordre de création), `INV-3` (hors-ligne).
- Must not change : l'aspect et les textes de Today, Backlog et Édition ; la bulle et la célébration de l'epic Today (elles lisent `today()` : même forme de lignes, même ordre).
- Must not change : la clé `daybyday.state`, jamais écrite ni supprimée.
- Hors périmètre : création des habitudes d'un nouveau jour, calcul du Backlog sur les jours passés, changement de date à l'écran, purge (stories suivantes).

## Verification

| Case / ID | Input / Condition | Expected Observable Output | Check Method |
| --- | --- | --- | --- |
| E03-REQ-01, 02 | Journal créé, un élément, une entrée | Entrée retrouvée par (date, itemId) avec done, added, updatedAt, deviceId ; élément avec updatedAt, deviceId | Test unitaire du store |
| E03-REQ-03 | Instants autour du passage à l'heure d'été (2026-03-28T23:30Z, 2026-03-29T22:30Z), fuseau de test Pacific/Auckland | Dates de Paris 2026-03-29 puis 2026-03-30 ; jour de la semaine correspondant | Test unitaire avec horloge injectée |
| E03-REQ-04, 14 | Actions avec `fetch` et XHR espionnés, hors-ligne | Aucun appel réseau ; Today ne montre que les entrées non supprimées de la date du jour | Test unitaire + test d'interface hors-ligne |
| E03-REQ-05 | Premier lancement, puis relancement | Un `deviceId` créé, identique au relancement, présent sur chaque écriture | Test unitaire |
| E03-REQ-06, 07, 08 | État V1 : 3 éléments, Today de 2 entrées dont 1 cochée, `currentDayKey` = date | 3 éléments avec updatedAt = createdAt, même ordre ; 2 entrées à cette date, même état, même ordre | Test unitaire avec fixture V1 |
| E03-REQ-06 | État V1 aux champs absents (`today`, `currentDayKey`) | Valeurs par défaut de la V1, aucune erreur | Test unitaire |
| E03-REQ-09 | Habitude prévue le jour V1 sans entrée dans Today | Entrée de ce jour marquée supprimée, absente de Today | Test unitaire |
| E03-REQ-10 | Contenu brut de `daybyday.state` avant et après lancement et actions | Chaînes identiques | Test unitaire sur `localStorage` |
| E03-REQ-11 | Données V2 déjà présentes et `daybyday.state` différent | Données V2 inchangées | Test unitaire |
| E03-REQ-12 | `daybyday.state` = `{oups` | Journal vide, chaîne V1 intacte, pas d'exception | Test négatif |
| E03-REQ-13 | `setItem` de la clé V2 lève une erreur | `daybyday.state` intact ; au lancement suivant sans erreur, la migration aboutit | Test négatif en deux lancements |
| E03-REQ-15, 16 | Habitudes A, B créées automatiquement ; ajouts X puis Y ; cocher X, décocher A | Ordre A, B, X, Y avant et après chaque coche | Test unitaire |
| E03-REQ-17, 18 | Ajouter Z, puis Z de nouveau | Une seule entrée Z non cochée, en fin de Today | Test unitaire |
| E03-REQ-17 | Retirer Z puis le rajouter | Une entrée Z non supprimée ; même clé, pas de doublon | Test unitaire |
| E03-REQ-19 | Cocher puis décocher | done s'inverse ; updatedAt croît et deviceId = appareil à chaque fois | Test unitaire |
| E03-REQ-20 | Retirer une ligne de Today | Entrée marquée supprimée ; l'élément reste dans le Backlog | Test unitaire |
| E03-REQ-21, 22 | Supprimer un élément ayant une entrée hier et une aujourd'hui | Élément marqué supprimé ; entrée d'aujourd'hui supprimée ; entrée d'hier inchangée ; ni Backlog ni Today ne l'affichent | Test unitaire |
| E03-REQ-23 | Créer une Task depuis Today, une Habit prévue aujourd'hui, une Habit d'un autre jour | Task en fin de Backlog et dans Today ; Habit du jour dans Today ; l'autre seulement dans le Backlog | Test unitaire |
| E03-REQ-24 | Retirer puis ajouter le jour de la semaine courant à une habitude | Entrée d'aujourd'hui supprimée, puis recréée | Test unitaire |
| E03-REQ-25 | Éléments créés dans l'ordre A, B, C ; filtre et recherche | Backlog A, B, C ; aucun tri | Test unitaire + test d'interface |

Verify : lancer l'app V2 avec une copie d'un état V1 réel dans `localStorage` ; Today et Backlog montrent les mêmes éléments dans le même ordre ; en mode avion, ajouter, cocher, retirer, modifier et supprimer fonctionnent ; `daybyday.state` n'a pas bougé.

## References

- parent — `_bmad-output/initiative-daybyday-v2/tickets/epic-journal-par-jour/epic-journal-par-jour.md`, sections Requirements et Notes
- architecture — `_bmad-output/arch-daybyday-v2/arch-daybyday-v2.md` (AD-1, AD-2, AD-3, AD-8)
- design — `_bmad-output/design-system/EXPERIENCE.md#state-patterns`

## Notes

- Assumption : l'interface publique du store (`today()`, `backlog()`, `getItem`, `addTask`, `addHabit`, `addNewTaskToToday`, `addToToday`, `removeFromToday`, `toggleDone`, `deleteItem`, `updateTaskName`, `updateHabit`) est conservée pour que les écrans changent le moins possible ; à confirmer par Amelia au plan.
- Assumption : tant que la story 2 n'est pas faite, `backlog()` liste tous les éléments non supprimés et un nouveau jour affiche un Today vide. Les stories 1 et 2 sont construites à la suite.
- Assumption : l'horloge (date et fuseau) est injectable pour les tests.
- Risque élevé : la migration touche les seules données de l'utilisateur ; vérification au-delà des critères : relancer la migration 100 fois sur la copie d'un état V1 réel et comparer la sortie.
