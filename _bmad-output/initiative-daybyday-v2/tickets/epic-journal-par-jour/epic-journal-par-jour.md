---
tracker_id: ""
type: epic
status: done
title: "Journal par jour et migration V1"
parent: initiative-daybyday-v2
covers: [E03]
okrs: []
invariants: [INV-1, INV-2, INV-3]
sources:
  - _bmad-output/initiative-daybyday-v2/initiative-daybyday-v2.md
companions:
  - _bmad-output/design-system/DESIGN.md
  - _bmad-output/design-system/EXPERIENCE.md
  - _bmad-output/arch-daybyday-v2/arch-daybyday-v2.md
after: []
refined: true
risk: high
---

# Journal par jour et migration V1

## Description

L'app garde une trace de chaque jour en local, calcule le Backlog sans changement de jour exécuté, et reprend les données V1 sans perte.

## Outcome

Le créateur ne perd aucune donnée V1 et l'app se comporte identiquement quel que soit l'appareil qui s'ouvre en premier.

## Invariants

- **INV-1 — binding :** Today shall afficher uniquement les éléments de la date courante (Europe/Paris), sans élément d'un autre jour.
- **INV-2 — binding :** L'app shall conserver l'ordre de création des éléments de l'utilisateur, sans tri automatique.
- **INV-3 — binding :** L'app shall permettre d'ajouter, cocher et retirer des éléments sans réseau.

## Requirements

Modèle et stockage local (AD-2, AD-3) :

- **E03-REQ-01 — Entrée de journal :** Le store shall identifier chaque entrée de journal par la paire (date, itemId) et lui associer done, added, updatedAt, deviceId et deletedAt facultatif.
- **E03-REQ-02 — Éléments datés :** Le store shall associer à chaque élément updatedAt, deviceId et deletedAt facultatif, en plus des champs de la V1.
- **E03-REQ-03 — Date de Paris :** Le store shall calculer la date du jour et le jour de la semaine en Europe/Paris, quel que soit le fuseau de l'appareil.
- **E03-REQ-04 — Stockage hors-ligne :** Le store shall lire et écrire le journal dans le stockage local de l'appareil, sans requête réseau.
- **E03-REQ-05 — Identifiant d'appareil :** WHEN l'app démarre sans identifiant d'appareil, le store shall en générer un et le conserver pour toutes ses écritures.

Migration non destructive de la V1 (AD-8) :

- **E03-REQ-06 — Éléments migrés :** WHEN l'app démarre avec `daybyday.state` et sans données V2, elle shall reprendre chaque élément V1 avec updatedAt égal à createdAt.
- **E03-REQ-07 — Today migré :** WHEN la migration s'exécute, elle shall créer une entrée de journal à la date `currentDayKey` pour chaque entrée du Today V1, avec le même état coché.
- **E03-REQ-08 — Ordre migré :** La migration shall conserver l'ordre du Backlog V1 et l'ordre du Today V1.
- **E03-REQ-09 — Habitude retirée :** WHEN une habitude prévue le jour `currentDayKey` n'a pas d'entrée dans le Today V1, la migration shall écrire pour ce jour une entrée marquée supprimée.
- **E03-REQ-10 — Sauvegarde V1 :** L'app shall laisser `daybyday.state` identique avant et après la migration, sans l'écrire ni le supprimer.
- **E03-REQ-11 — Migration unique :** WHEN des données V2 existent, l'app shall ignorer `daybyday.state` et ne modifier aucune donnée V2.
- **E03-REQ-12 — V1 illisible :** IF `daybyday.state` n'est pas un JSON lisible, THEN l'app shall démarrer avec un journal vide et laisser `daybyday.state` intact.
- **E03-REQ-13 — Écriture refusée :** IF l'écriture des données V2 échoue pendant la migration, THEN l'app shall laisser `daybyday.state` intact et retenter la migration au lancement suivant.

Today et Backlog sur le journal, actions de la V1 :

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

Un jour qui commence sans changement de jour exécuté (AD-3) :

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

Un an d'historique sans régression :

- **E03-REQ-38 — Purge des entrées :** WHEN l'app s'ouvre, le store shall supprimer les entrées datées de plus d'un an.
- **E03-REQ-39 — Purge des marqueurs :** WHEN l'app s'ouvre, le store shall supprimer les éléments et entrées marqués supprimés depuis plus d'un an.
- **E03-REQ-40 — Backlog préservé :** IF la purge supprime l'entrée cochée d'une Task existante, THEN le store shall supprimer aussi cette Task.
- **E03-REQ-41 — Parité avec la V1 :** Pour toute suite d'actions et de changements de jour, Today et Backlog shall afficher les mêmes éléments, dans le même ordre, que l'algorithme V1.
- **E03-REQ-42 — Données réelles :** WHEN l'app V2 ouvre une copie de l'état V1 réel du créateur, elle shall afficher tous ses éléments et son Today.
- **E03-REQ-43 — Volume :** Un an de journal à 20 entrées par jour shall occuper moins de 2 Mo de stockage local.

## Story Coverage Matrix

| Story | Chunky Vertical Slice | Requirements Covered | Binding Invariants | OKRs Moved |
| --- | --- | --- | --- | --- |
| **1** | Mes données V1 sont reprises dans le journal : migration, modèle, stockage, Today et Backlog lisent le journal et toutes les actions de la V1 y écrivent | E03-REQ-01 à E03-REQ-25 | INV-1, INV-2, INV-3 | — |
| **2** | Chaque jour démarre tout seul : habitudes créées sans doublon, Backlog calculé, date qui change à l'écran | E03-REQ-26 à E03-REQ-37 | INV-1, INV-2, INV-3 | — |
| **3** | Un an de journal sans régression : purge, parité avec la V1 sur scénarios et sur les données réelles, volume | E03-REQ-38 à E03-REQ-43 | INV-2, INV-3 | — |

## Done when

- Les données V1 existantes sont converties sans perte, dans le même ordre, et `daybyday.state` reste intact (E03-REQ-06 à 13, AD-8).
- Une suite de jours simulée donne à l'écran les mêmes Today et Backlog qu'avec l'algorithme V1, calculés depuis le journal sans changement de jour exécuté (E03-REQ-26 à 37, E03-REQ-41, AD-3).
- Les entrées et marqueurs de plus d'un an sont purgés sans changer le Backlog (E03-REQ-38 à 40).
- Ajouter, cocher et retirer fonctionnent sans réseau, Today ne montre que la date du jour à Paris et l'ordre de création est conservé (INV-1, INV-2, INV-3).
- La copie de l'état V1 réel du créateur s'ouvre en V2 avec tous ses éléments (E03-REQ-42).

## Boundaries

- Non-goal : Pas de serveur ni de synchronisation (lot 6) ; pas d'écran Suivi (lot 4) ; pas de nouveau texte ni de nouvel écran.
- Non-goal : Aucune règle de la tuile « Et celle-là ? » (lot 5), y compris « Garder » : elle ajoutera son propre champ.
- Touch point : bulle d'encouragement et célébration de Today — owner : epic-today-encourageant ; le journal ne les modifie pas.
- Touch point : lecture de `entries` par date pour le Suivi — owner : epic-suivi.

## References

- parent — `_bmad-output/initiative-daybyday-v2/initiative-daybyday-v2.md`, capacité E03
- design — `_bmad-output/design-system/DESIGN.md`, `_bmad-output/design-system/EXPERIENCE.md` (state-patterns, ligne « Changement de jour »)
- architecture — `_bmad-output/arch-daybyday-v2/arch-daybyday-v2.md` (AD-1, AD-2, AD-3, AD-8)

## Notes

- Assumption : pas d'offre Sally ni Winston ; l'écran ne change pas et AD-2, AD-3, AD-8 posent le modèle ; l'enjeu est personnel. À confirmer.
- Assumption : découpage en trois stories construites en file (même service de stockage). Après la story 1 seule, le changement de jour n'est pas encore géré ; les stories 1 et 2 ne sont pas livrées séparément. À confirmer.
- Assumption : `added` vaut vrai pour tout ce que l'utilisateur ajoute à Today et faux pour les habitudes créées automatiquement ; Today met d'abord les entrées à `added` faux (E03-REQ-15, comme la V1).
- Assumption : l'entrée de journal reçoit un champ `addedAt` en plus de AD-3, pour que cocher ne change pas le rang (INV-2). La synchronisation du lot 6 devra le transporter.
- Assumption : la migration date les entrées à `currentDayKey` de la V1 (et non à la date d'ouverture, contrairement à la lecture littérale de AD-8 « entrées d'aujourd'hui ») ; si ce jour est passé, les tâches cochées disparaissent du Backlog comme le ferait le changement de jour V1.
- Assumption : les migrés prennent `added` vrai et un `addedAt` croissant selon l'ordre du Today V1, ce qui conserve cet ordre exactement.
- Assumption : le jeu de données V2 vit dans une seule clé `daybyday.v2` du `localStorage` (hypothèse « localStorage suffit » de l'architecture, vérifiée par E03-REQ-43) ; le `deviceId` vit dans sa propre clé.
- Assumption : le jour change à l'écran au retour au premier plan et à minuit de Paris ; la V1 ne le faisait qu'au chargement. Sans cela, INV-1 serait faux pour une app laissée ouverte. À confirmer.
- Assumption : la date de Paris remplace l'heure locale de la V1 ; sans effet pour un appareil réglé sur la France.
- Assumption : supprimer un élément garde ses entrées passées (Suivi fidèle) ; Today ignore toute entrée dont l'élément est supprimé.
- Assumption : la purge d'une Task cochée il y a plus d'un an supprime aussi la Task, invisible depuis longtemps (E03-REQ-40) ; l'alternative était de garder ces entrées pour toujours. À confirmer.
- Assumption : « plus d'un an » = plus de 365 jours avant la date du jour à Paris ; le volume de référence (20 entrées par jour, 2 Mo) est une estimation de Sofia.
- Assumption : le marqueur de suppression d'une entrée recréée le même jour (retrait puis nouvel ajout) est levé : même clé, deletedAt effacé, updatedAt neuf.

