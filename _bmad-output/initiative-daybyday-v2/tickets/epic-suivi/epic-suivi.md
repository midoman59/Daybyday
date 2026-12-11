---
tracker_id: ""
type: epic
title: "Écran Suivi"
parent: initiative-daybyday-v2
covers: [E04]
okrs: []
invariants: [INV-1, INV-3, INV-4, INV-6]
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
refined: true
risk: medium
---

# Écran Suivi

## Description

L'utilisateur voit sa semaine ou son mois en cases d'intensité d'indigo, sur un an d'historique, sans aucun rouge.

## Outcome

Le créateur voit d'un coup d'œil s'il a bien suivi ses tâches sur la semaine ou le mois.

## Invariants

- **INV-1 — binding :** Today shall afficher uniquement les éléments de la date courante (Europe/Paris), sans élément d'un autre jour.
- **INV-3 — binding :** L'app shall permettre d'ajouter, cocher et retirer des éléments sans réseau.
- **INV-4 — binding :** Chaque écran shall respecter les contrastes WCAG AA et des cibles tactiles d'au moins 44 × 44 px.
- **INV-6 — binding :** L'app shall ne jamais afficher de série (streak), de score ni de rouge d'échec.

## Requirements

Navigation et écran Suivi (EXPERIENCE : Information Architecture, Flow 7) :

- **E04-REQ-01 — Destination Suivi :** La navigation flottante shall proposer une troisième destination « Suivi », icône `chart-no-axes-column`, qui ouvre l'écran Suivi.
- **E04-REQ-02 — Today sans Suivi :** Today shall n'afficher aucune case, aucun état ni aucune donnée du Suivi.
- **E04-REQ-03 — Ouverture sur la semaine :** WHEN l'écran Suivi s'ouvre, il shall afficher la semaine contenant la date du jour à Paris.
- **E04-REQ-04 — Semaine du lundi au dimanche :** La vue Semaine shall afficher sept cases, du lundi au dimanche, sous les initiales L, M, M, J, V, S, D.
- **E04-REQ-05 — Titre et flèches :** L'écran shall afficher le titre de la période entre les boutons « Période précédente » et « Période suivante ».

Les trois états d'un jour (AD-3) :

- **E04-REQ-06 — Journée complète :** Le Suivi shall afficher « complète » pour un jour ayant au moins une entrée non supprimée, toutes cochées.
- **E04-REQ-07 — En partie :** Le Suivi shall afficher « en partie » pour un jour ayant au moins une entrée non supprimée cochée et au moins une non cochée.
- **E04-REQ-08 — Pas faite, rien de coché :** Le Suivi shall afficher « pas faite » pour un jour dont aucune entrée non supprimée n'est cochée.
- **E04-REQ-09 — Journée sans élément :** Le Suivi shall afficher « pas faite » pour un jour sans entrée non supprimée, y compris avant le premier usage de l'app.
- **E04-REQ-10 — Éléments supprimés :** Le Suivi shall compter les entrées non supprimées d'un jour passé même si leur élément a été supprimé depuis.
- **E04-REQ-11 — Aujourd'hui en direct :** La case d'aujourd'hui shall refléter l'état courant des lignes de Today, sans rechargement.
- **E04-REQ-12 — Jours à venir :** Le Suivi shall afficher chaque jour postérieur à la date du jour comme « à venir », atténué, bordure en tirets, sans état.
- **E04-REQ-13 — Aujourd'hui repéré :** Le Suivi shall marquer la case du jour par un anneau décalé de 2 px et le mot « aujourd'hui » dans son libellé.

Forme, libellés et ton (DESIGN : Cases du Suivi) :

- **E04-REQ-14 — Forme et non couleur seule :** Le Suivi shall afficher complète en plein avec coche, en partie en rayé avec bordure et « ½ », pas faite en vide avec bordure.
- **E04-REQ-15 — Libellé accessible :** Chaque case shall porter un libellé donnant le jour de la semaine, le numéro du jour et l'état, comme « mardi 8 : en partie ».
- **E04-REQ-16 — Légende permanente :** L'écran shall afficher en permanence la légende « Journée complète », « En partie », « Pas faite » avec les trois formes.
- **E04-REQ-17 — Aucun rouge :** Le Suivi shall utiliser uniquement les teintes d'indigo et de neutre de la charte, sans rouge ni teinte d'alerte.
- **E04-REQ-18 — Aucune statistique :** Le Suivi shall n'afficher ni série, ni score, ni pourcentage, ni moyenne, ni compteur de jours, ni comparaison entre périodes.
- **E04-REQ-19 — Suivi vide :** IF la période ne contient aucune entrée, THEN le Suivi shall afficher des cases « pas faite » et la légende, sans phrase.

Semaine par semaine, sur un an (brief : historique d'un an) :

- **E04-REQ-20 — Semaine voisine :** WHEN l'utilisateur touche une flèche en vue Semaine, l'écran shall afficher la semaine précédente ou suivante, sept jours plus tôt ou plus tard.
- **E04-REQ-21 — Un an en arrière, en semaine :** La vue Semaine shall permettre de remonter jusqu'à la semaine contenant la date du jour moins 365 jours, pas au-delà.
- **E04-REQ-22 — Pas de futur, en semaine :** La vue Semaine shall ne pas afficher de semaine postérieure à celle de la date du jour.
- **E04-REQ-23 — Flèche en butée :** IF la période voisine n'est pas affichable, THEN l'écran shall garder la flèche visible, désactivée et annoncée comme telle.
- **E04-REQ-24 — Changement de jour :** WHEN la date de Paris change pendant que le Suivi est ouvert, l'écran shall déplacer le repère d'aujourd'hui et recalculer les jours à venir.

Données, calcul et accessibilité :

- **E04-REQ-25 — Calcul local :** Le Suivi shall calculer chaque état sur l'appareil depuis le journal, sans requête réseau.
- **E04-REQ-26 — Lecture seule :** Le Suivi shall ne modifier aucune entrée ni aucun élément du journal.
- **E04-REQ-27 — Cibles tactiles :** Chaque flèche de période shall mesurer au moins 44 × 44 px, à 360, 390 et 1200 px de large.
- **E04-REQ-28 — Contraste :** Chaque état de case et chaque texte du Suivi shall atteindre le contraste WCAG AA, 3:1 pour les formes, en clair et en sombre.
- **E04-REQ-29 — Sans débordement :** Le Suivi shall s'afficher sans défilement horizontal à 360, 390 et 1200 px de large, texte zoomé à 200 %.

Bascule Semaine / Mois :

- **E04-REQ-30 — Bascule :** L'écran shall proposer une bascule « Semaine » / « Mois » dont le segment actif est annoncé comme appuyé.
- **E04-REQ-31 — Vue Mois :** WHEN l'utilisateur choisit Mois, l'écran shall afficher le mois civil du jour, une case par jour, sous l'initiale de son jour de la semaine.
- **E04-REQ-32 — Retour à la période courante :** WHEN l'utilisateur change de vue, l'écran shall afficher la période de la nouvelle vue contenant la date du jour.
- **E04-REQ-33 — Mois voisin :** WHEN l'utilisateur touche une flèche en vue Mois, l'écran shall afficher le mois précédent ou suivant.
- **E04-REQ-34 — Un an en arrière, en mois :** La vue Mois shall permettre de remonter jusqu'au mois contenant la date du jour moins 365 jours, pas au-delà.
- **E04-REQ-35 — Pas de futur, en mois :** La vue Mois shall ne pas afficher de mois postérieur à celui de la date du jour.
- **E04-REQ-36 — Mêmes états en Mois :** La vue Mois shall appliquer les mêmes états, formes, libellés accessibles et légende que la vue Semaine.
- **E04-REQ-37 — Changement de jour en Mois :** WHEN la date de Paris change pendant que la vue Mois est ouverte, l'écran shall déplacer le repère d'aujourd'hui.
- **E04-REQ-38 — Bascule tactile :** Chaque segment de la bascule shall mesurer au moins 44 px de haut et 44 px de large, à 360, 390 et 1200 px.

## Story Coverage Matrix

| Story | Chunky Vertical Slice | Requirements Covered | Binding Invariants | OKRs Moved |
| --- | --- | --- | --- | --- |
| **1** | Je vois ma semaine d'un coup d'œil : destination Suivi, calcul des états depuis le journal, vue Semaine, légende, libellés, navigation sur un an | E04-REQ-01 à E04-REQ-29 | INV-1, INV-3, INV-4, INV-6 | — |
| **2** | Je passe au mois et je remonte sur un an : bascule, vue Mois, bornes, changement de jour | E04-REQ-30 à E04-REQ-38 | INV-4, INV-6 | — |

## Done when

- Suivi est la troisième destination de la navigation et s'ouvre sur la semaine courante, sans rien du Suivi sur Today (E04-REQ-01 à 03).
- Un jour complet, en partie, pas fait ou sans élément s'affiche en plein, rayé avec « ½ » ou vide, avec son libellé accessible, en clair et en sombre (E04-REQ-06 à 09, 14, 15, 28).
- La bascule Semaine / Mois et les flèches parcourent un an d'historique, sans période future ni au-delà d'un an (E04-REQ-20 à 22, 30 à 35).
- Aucun rouge, série, score ni statistique n'apparaît, et le Suivi vide reste sans phrase (E04-REQ-17 à 19, INV-6).
- Cibles d'au moins 44 px et absence de défilement horizontal vérifiées à 360, 390 et 1200 px (E04-REQ-27, 29, 38, INV-4).
- Le Suivi se calcule hors-ligne et ne modifie aucune donnée (E04-REQ-25, 26, INV-3).

## Boundaries

- Non-goal : Pas de statistiques, de moyennes ni de comparaison ; rien du passé sur Today. Les tuiles « Jours complets » et « Cases cochées » de la maquette `screens-2.html` sont hors périmètre (voir Notes).
- Non-goal : Aucune action sur une case : pas de détail du jour, pas d'édition du passé, pas d'export. L'export des données reste hors lot (voir `deferred-work.md`).
- Non-goal : Pas de synchronisation (lot 6) ni de rappel (lot 7).
- Touch point : lecture des entrées par date dans le store, ajoutée en lecture seule ; owner : epic-journal-par-jour (le modèle), consommée ici.
- Touch point : `NAV_DESTINATIONS` et jetons de couleur `track-partial` et `track-line` ; owner : epic-nouvelle-charte, étendus ici sans changer le reste de la charte.

## References

- parent — `_bmad-output/initiative-daybyday-v2/initiative-daybyday-v2.md`, capacité E04
- design — `_bmad-output/design-system/DESIGN.md` (Cases du Suivi, Bascule Semaine / Mois), `_bmad-output/design-system/EXPERIENCE.md` (Information Architecture, Accessibility Floor, Flow 7)
- design — `_bmad-output/design-system/.working/screens-2.html` (écran Suivi, section `#s-suivi`)
- architecture — `_bmad-output/arch-daybyday-v2/arch-daybyday-v2.md` (AD-3, journal par jour)
- brief — `_bmad-output/brief-daybyday-v2/brief-daybyday-v2.md` (Suivi : journée sans élément = « pas faite », historique d'un an)

## Notes

- Assumption (2026-12-11) : pas d'offre Sally ni Winston ; la charte, la maquette et AD-3 posent l'écran et le calcul, et l'enjeu est personnel. À confirmer.
- Assumption : découpage en deux stories construites en file (même écran, même service) : semaine d'abord, mois ensuite. Livrées ensemble. À confirmer.
- Assumption : un jour est « complet » si toutes ses entrées non supprimées sont cochées, « en partie » si certaines le sont, « pas faite » sinon (AD-3 : cochées / total). Le jour d'aujourd'hui suit la même règle en direct.
- Assumption : la semaine commence le lundi (maquette L M M J V S D) ; le mois se lit en grille de sept colonnes, le premier jour sous son jour de la semaine.
- Assumption : on ne remonte pas au-delà de la période contenant la date du jour moins 365 jours, comme la purge de E03 ; on ne va pas dans le futur. Les jours de cette première période plus vieux qu'un an s'affichent « pas faite », leurs données étant purgées.
- Assumption : changer de vue ramène à la période courante, et la vue choisie n'est pas mémorisée entre deux ouvertures. À confirmer.
- Assumption : les cases ne sont pas interactives, donc la cible de 44 px (INV-4) s'applique aux flèches et à la bascule ; les cases carrées gardent la taille de la grille (7 colonnes, écart 8 px, 6 px sous 380 px).
- Assumption : la bordure de la case « pas faite » atteint 3:1 avec la teinte `control-border` déjà utilisée par la charte, `track-line` seule restant sous 3:1 (constat de la story 1.1) ; `track-partial` sert de rayures sous la bordure `primary`.
- Assumption : la maquette n'affiche pas le numéro du jour dans les cases ; il reste dans le libellé accessible. Un petit numéro visible, utile en vue Mois, est une décision de design à prendre par l'utilisateur ou Sally ; hors périmètre ici.
- Assumption : le libellé accessible garde la forme de `DESIGN.md` (« mardi 8 : en partie ») ; le mois s'ajoute au titre de la période, pas à chaque case.
- Assumption (maquette contre limite de l'epic) : la maquette `screens-2.html` montre deux tuiles de chiffres sous la grille (« Jours complets », « Cases cochées »), alors que la limite de cet epic exclut les statistiques et `DESIGN.md` n'en décrit aucune. Choix retenu : hors périmètre (E04-REQ-18). À confirmer ; si le créateur les veut, ajouter une exigence puis re-découper.
- Risque faible : le calcul lit toutes les entrées d'une période ; au plus quelques milliers d'entrées (E03-REQ-43), sans problème de volume.
