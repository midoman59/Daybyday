---
id: 1
type: story
title: "Je vois ma semaine d'un coup d'œil dans le Suivi"
parent: epic-suivi
covers: [E04-REQ-01, E04-REQ-02, E04-REQ-03, E04-REQ-04, E04-REQ-05, E04-REQ-06, E04-REQ-07, E04-REQ-08, E04-REQ-09, E04-REQ-10, E04-REQ-11, E04-REQ-12, E04-REQ-13, E04-REQ-14, E04-REQ-15, E04-REQ-16, E04-REQ-17, E04-REQ-18, E04-REQ-19, E04-REQ-20, E04-REQ-21, E04-REQ-22, E04-REQ-23, E04-REQ-24, E04-REQ-25, E04-REQ-26, E04-REQ-27, E04-REQ-28, E04-REQ-29]
invariants: [INV-1, INV-3, INV-4, INV-6]
context: [_bmad-output/design-system/DESIGN.md, _bmad-output/design-system/EXPERIENCE.md, _bmad-output/design-system/.working/screens-2.html, _bmad-output/arch-daybyday-v2/arch-daybyday-v2.md, daybyday-web/src/app/shared/floating-nav/floating-nav.component.ts, daybyday-web/src/app/app.routes.ts, daybyday-web/src/app/core/services/day-by-day-store.service.ts, daybyday-web/src/styles.scss]
after: [epic-journal-par-jour, epic-nouvelle-charte]
refined: true
hitl: false
risk: medium
---

# Je vois ma semaine d'un coup d'œil dans le Suivi

## Description

L'utilisateur ouvre un écran Suivi séparé, troisième destination de la navigation, et voit sa semaine en cases complète, en partie ou pas faite, calculées depuis le journal, sur un an d'historique.

## Requirements

- **E04-REQ-01 — Destination Suivi :** La navigation flottante shall proposer une troisième destination « Suivi », icône `chart-no-axes-column`, qui ouvre l'écran Suivi.
- **E04-REQ-02 — Today sans Suivi :** Today shall n'afficher aucune case, aucun état ni aucune donnée du Suivi.
- **E04-REQ-03 — Ouverture sur la semaine :** WHEN l'écran Suivi s'ouvre, il shall afficher la semaine contenant la date du jour à Paris.
- **E04-REQ-04 — Semaine du lundi au dimanche :** La vue Semaine shall afficher sept cases, du lundi au dimanche, sous les initiales L, M, M, J, V, S, D.
- **E04-REQ-05 — Titre et flèches :** L'écran shall afficher le titre de la période entre les boutons « Période précédente » et « Période suivante ».
- **E04-REQ-06 — Journée complète :** Le Suivi shall afficher « complète » pour un jour ayant au moins une entrée non supprimée, toutes cochées.
- **E04-REQ-07 — En partie :** Le Suivi shall afficher « en partie » pour un jour ayant au moins une entrée non supprimée cochée et au moins une non cochée.
- **E04-REQ-08 — Pas faite, rien de coché :** Le Suivi shall afficher « pas faite » pour un jour dont aucune entrée non supprimée n'est cochée.
- **E04-REQ-09 — Journée sans élément :** Le Suivi shall afficher « pas faite » pour un jour sans entrée non supprimée, y compris avant le premier usage de l'app.
- **E04-REQ-10 — Éléments supprimés :** Le Suivi shall compter les entrées non supprimées d'un jour passé même si leur élément a été supprimé depuis.
- **E04-REQ-11 — Aujourd'hui en direct :** La case d'aujourd'hui shall refléter l'état courant des lignes de Today, sans rechargement.
- **E04-REQ-12 — Jours à venir :** Le Suivi shall afficher chaque jour postérieur à la date du jour comme « à venir », atténué, bordure en tirets, sans état.
- **E04-REQ-13 — Aujourd'hui repéré :** Le Suivi shall marquer la case du jour par un anneau décalé de 2 px et le mot « aujourd'hui » dans son libellé.
- **E04-REQ-14 — Forme et non couleur seule :** Le Suivi shall afficher complète en plein avec coche, en partie en rayé avec bordure et « ½ », pas faite en vide avec bordure.
- **E04-REQ-15 — Libellé accessible :** Chaque case shall porter un libellé donnant le jour de la semaine, le numéro du jour et l'état, comme « mardi 8 : en partie ».
- **E04-REQ-16 — Légende permanente :** L'écran shall afficher en permanence la légende « Journée complète », « En partie », « Pas faite » avec les trois formes.
- **E04-REQ-17 — Aucun rouge :** Le Suivi shall utiliser uniquement les teintes d'indigo et de neutre de la charte, sans rouge ni teinte d'alerte.
- **E04-REQ-18 — Aucune statistique :** Le Suivi shall n'afficher ni série, ni score, ni pourcentage, ni moyenne, ni compteur de jours, ni comparaison entre périodes.
- **E04-REQ-19 — Suivi vide :** IF la période ne contient aucune entrée, THEN le Suivi shall afficher des cases « pas faite » et la légende, sans phrase.
- **E04-REQ-20 — Semaine voisine :** WHEN l'utilisateur touche une flèche en vue Semaine, l'écran shall afficher la semaine précédente ou suivante, sept jours plus tôt ou plus tard.
- **E04-REQ-21 — Un an en arrière, en semaine :** La vue Semaine shall permettre de remonter jusqu'à la semaine contenant la date du jour moins 365 jours, pas au-delà.
- **E04-REQ-22 — Pas de futur, en semaine :** La vue Semaine shall ne pas afficher de semaine postérieure à celle de la date du jour.
- **E04-REQ-23 — Flèche en butée :** IF la période voisine n'est pas affichable, THEN l'écran shall garder la flèche visible, désactivée et annoncée comme telle.
- **E04-REQ-24 — Changement de jour :** WHEN la date de Paris change pendant que le Suivi est ouvert, l'écran shall déplacer le repère d'aujourd'hui et recalculer les jours à venir.
- **E04-REQ-25 — Calcul local :** Le Suivi shall calculer chaque état sur l'appareil depuis le journal, sans requête réseau.
- **E04-REQ-26 — Lecture seule :** Le Suivi shall ne modifier aucune entrée ni aucun élément du journal.
- **E04-REQ-27 — Cibles tactiles :** Chaque flèche de période shall mesurer au moins 44 × 44 px, à 360, 390 et 1200 px de large.
- **E04-REQ-28 — Contraste :** Chaque état de case et chaque texte du Suivi shall atteindre le contraste WCAG AA, 3:1 pour les formes, en clair et en sombre.
- **E04-REQ-29 — Sans débordement :** Le Suivi shall s'afficher sans défilement horizontal à 360, 390 et 1200 px de large, texte zoomé à 200 %.

## Invariants & Boundaries

- Binding invariants : `INV-1` (Today du jour : rien du Suivi sur Today), `INV-3` (hors-ligne), `INV-4` (cibles 44 px, contrastes AA), `INV-6` (ni rouge, ni série, ni score).
- Must not change : Today, Backlog, Édition et leurs écritures ; l'ordre et le fonctionnement des destinations existantes ; le contenu de `daybyday.v2` (le Suivi lit seulement).
- Hors périmètre : bascule Mois et vue Mois (story 2), tuiles de chiffres de la maquette, détail ou édition d'un jour, export.

## Verification

| Case / ID | Input / Condition | Expected Observable Output | Check Method |
| --- | --- | --- | --- |
| E04-REQ-01, 02 | Navigation ouverte sur Today, puis sur Suivi | Trois destinations Today, Backlog, Suivi (`aria-label`), icône `chart-no-axes-column` ; Today sans cases du Suivi | Test de composant (le test existant « deux destinations » devient trois) |
| E04-REQ-03, 04, 05 | Date simulée vendredi 11 décembre 2026 | Titre « Semaine du 7 au 13 décembre », sept cases L M M J V S D, deux flèches nommées | Test de composant avec horloge |
| E04-REQ-06, 07, 08, 09, 10 | Jours de test : 3/3 cochées, 1/3, 0/3, aucune entrée, entrée d'un élément supprimé depuis, entrée retirée (supprimée) | Complète, en partie, pas faite, pas faite, comptée, non comptée | Tests unitaires du calcul sur journal de test |
| E04-REQ-11 | Cocher puis décocher une ligne de Today, retour sur Suivi | La case d'aujourd'hui passe de pas faite à en partie ou complète, sans rechargement | Test de composant avec le vrai store |
| E04-REQ-12, 13 | Mercredi affiché un vendredi ; case du jour | Jours à venir atténués, bordure en tirets, libellé « à venir » ; case du jour avec anneau et « aujourd'hui » dans le libellé | Test de composant et vérification des classes |
| E04-REQ-14, 15, 16 | Une case de chaque état | Plein avec coche, rayé avec « ½ » et bordure, vide avec bordure ; libellé « mardi 8 : en partie » ; légende des trois formes toujours visible | Test de composant (contenu et attributs) |
| E04-REQ-17, 18 | Écran Suivi rendu en clair et en sombre, journal chargé | Aucune teinte rouge dans les styles calculés ; aucun texte contenant %, série, score, moyenne, compteur | Test de composant sur styles calculés et texte |
| E04-REQ-19 | Journal vide | Sept cases « pas faite », légende visible, aucune phrase | Test de composant |
| E04-REQ-20, 21, 22, 23 | Flèches, jusqu'à la semaine du 365e jour passé puis au-delà ; semaine courante et flèche suivante | Semaine ± 7 jours ; flèche précédente désactivée à la semaine contenant date − 365 ; flèche suivante désactivée sur la semaine courante ; flèches visibles et annoncées désactivées | Test de composant avec horloge |
| E04-REQ-24 | Horloge avancée de minuit de Paris, écran ouvert | Anneau et libellé « aujourd'hui » passent au jour suivant ; les jours à venir se recalculent | Test de composant avec horloge |
| E04-REQ-25, 26 | Réseau coupé ; journal avant et après l'affichage et la navigation | Écran complet sans requête ; `daybyday.v2` identique à l'octet près | Test avec espion réseau et comparaison de la clé |
| E04-REQ-27, 28, 29 | 360, 390 et 1200 px, clair et sombre, texte à 200 % | Flèches d'au moins 44 × 44 px, contrastes AA et 3:1 pour les formes, aucun défilement horizontal | Test de mise en page et calcul de contraste sur les jetons (méthode du lot 1) |

Verify : ouvrir l'app avec un journal de test, toucher Suivi : la semaine courante apparaît en cases pleines, rayées « ½ » et vides, les jours à venir sont atténués, la flèche précédente s'arrête à un an, et Today ne montre rien du Suivi.

## References

- parent — `_bmad-output/initiative-daybyday-v2/tickets/epic-suivi/epic-suivi.md`, sections Requirements et Notes
- design — `_bmad-output/design-system/DESIGN.md` (Cases du Suivi, Navigation flottante, Do's and Don'ts)
- design — `_bmad-output/design-system/EXPERIENCE.md` (Information Architecture, Accessibility Floor, Flow 7)
- design — `_bmad-output/design-system/.working/screens-2.html` (section `#s-suivi`, styles `.cell`, `.legend`, `.mhead`)
- architecture — `_bmad-output/arch-daybyday-v2/arch-daybyday-v2.md` (AD-3 : Suivi(D) = entrées cochées / entrées totales de D)

## Notes

- Assumption : la lecture des entrées par date est un accès en lecture seule du store (un calcul d'état par jour), sans autre écriture ; le point de contact avec E03 est noté dans l'epic.
- Assumption : les jetons `track-partial` et `track-line` de `DESIGN.md` ne sont pas encore dans `styles.scss` ; la story les ajoute, avec la bordure de la case vide en `control-border` pour atteindre 3:1 (constat de la story 1.1).
- Assumption : la route est `/suivi`, la page se charge à la demande comme les autres, et la pilule de navigation ajoute la troisième destination dans `NAV_DESTINATIONS`.
- Assumption : un jour sans entrée avant le premier usage de l'app s'affiche « pas faite », comme le veut le brief ; aucune distinction « avant l'installation ».
- Assumption : les cases ne sont pas interactives ; le numéro du jour n'est pas affiché (maquette), seulement annoncé.
- Risque moyen : premier écran qui lit le journal par date et nouvelle destination de navigation. Une erreur de date (fuseau, lundi ou dimanche en tête, bornes d'un an) fausserait le Suivi sans rien casser ailleurs ; les tests d'horloge couvrent ces bornes.
