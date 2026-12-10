---
id: 3
type: story
title: "Un an de journal sans régression ni dérive"
parent: epic-journal-par-jour
covers: [E03-REQ-38, E03-REQ-39, E03-REQ-40, E03-REQ-41, E03-REQ-42, E03-REQ-43]
invariants: [INV-2, INV-3]
context: [_bmad-output/arch-daybyday-v2/arch-daybyday-v2.md, daybyday-web/src/app/core/services/day-by-day-store.service.ts]
after: [2]
refined: true
hitl: true
risk: medium
---

# Un an de journal sans régression ni dérive

## Description

Les entrées et marqueurs de plus d'un an sont purgés sans changer le Backlog, et le journal donne les mêmes Today et Backlog que la V1 sur des scénarios de plusieurs jours et sur une copie des données réelles du créateur. Le créateur copie son état V1 réel depuis l'app déployée.

## Requirements

- **E03-REQ-38 — Purge des entrées :** WHEN l'app s'ouvre, le store shall supprimer les entrées datées de plus d'un an.
- **E03-REQ-39 — Purge des marqueurs :** WHEN l'app s'ouvre, le store shall supprimer les éléments et entrées marqués supprimés depuis plus d'un an.
- **E03-REQ-40 — Backlog préservé :** IF la purge supprime l'entrée cochée d'une Task existante, THEN le store shall supprimer aussi cette Task.
- **E03-REQ-41 — Parité avec la V1 :** Pour toute suite d'actions et de changements de jour, Today et Backlog shall afficher les mêmes éléments, dans le même ordre, que l'algorithme V1.
- **E03-REQ-42 — Données réelles :** WHEN l'app V2 ouvre une copie de l'état V1 réel du créateur, elle shall afficher tous ses éléments et son Today.
- **E03-REQ-43 — Volume :** Un an de journal à 20 entrées par jour shall occuper moins de 2 Mo de stockage local.

## Invariants & Boundaries

- Binding invariants : `INV-2` (aucun tri, ordre de création), `INV-3` (hors-ligne).
- Must not change : le Backlog et le Today affichés (la purge ne se voit pas) ; `daybyday.state`.
- Hors périmètre : purge côté serveur et synchronisation (lot 6), écran Suivi (lot 4).
- Étape humaine (`hitl`) : le créateur copie la valeur de `daybyday.state` de sa V1 déployée (outils du navigateur, Application › Stockage local) et la dépose en dehors du dépôt ; si les noms sont privés, il les remplace avant de la donner.

## Verification

| Case / ID | Input / Condition | Expected Observable Output | Check Method |
| --- | --- | --- | --- |
| E03-REQ-38 | Entrées de J−364, J−365, J−366, J−400 | Celles de plus de 365 jours supprimées, les autres gardées | Test unitaire avec horloge |
| E03-REQ-39 | Éléments et entrées marqués supprimés il y a 364 et 366 jours | Seuls ceux de 366 jours disparaissent | Test unitaire |
| E03-REQ-40 | Task cochée il y a 400 jours, Habit existante, Task non cochée | Task cochée supprimée avec son entrée ; le Backlog affiché est identique avant et après la purge | Test unitaire avec comparaison du Backlog |
| E03-REQ-41 | 200 scénarios aléatoires de 400 jours (ajouts, coches, retraits, suppressions, ouvertures manquées) | À chaque jour, Today et Backlog égaux à ceux de l'algorithme V1 de `rolloverIfNeeded` | Test de propriété avec une copie de l'algorithme V1 dans le test |
| E03-REQ-42 | Copie de l'état V1 réel, migrée puis rouverte | Tous les éléments et le Today de la copie affichés, même ordre | Test avec la copie (ou, à défaut, la fixture synthétique) puis contrôle visuel par le créateur |
| E03-REQ-43 | 365 jours × 20 entrées, plus 200 éléments | Clé V2 sous 2 Mo ; lecture et écriture sans erreur de quota | Test unitaire de taille |

Verify : ouvrir l'app V2 avec la copie de l'état V1 réel du créateur ; il retrouve tous ses éléments dans l'ordre, et la simulation de 400 jours passe sans écart avec l'algorithme V1.

## References

- parent — `_bmad-output/initiative-daybyday-v2/tickets/epic-journal-par-jour/epic-journal-par-jour.md`, sections Requirements et Notes
- architecture — `_bmad-output/arch-daybyday-v2/arch-daybyday-v2.md` (AD-2, AD-3, AD-8, plan de validation test 6, question ouverte « Stockage local »)

## Notes

- Assumption : si le créateur ne fournit pas sa copie réelle, la fixture synthétique couvre E03-REQ-42 et le créateur constate l'ouverture sur son appareil après la mise à jour. À confirmer.
- Assumption : la copie de l'état réel n'est jamais commitée dans le dépôt (noms privés) ; seule une version anonymisée peut servir de fixture.
- Assumption : la parité avec la V1 est exacte hors fuseau ; la V1 n'a pas de purge, donc la comparaison ne porte que sur moins d'un an.
- Risque moyen : la question ouverte « localStorage ou IndexedDB » de l'architecture se ferme ici (E03-REQ-43) ; si les 2 Mo sont dépassés, la story remonte une question à Winston plutôt que de changer de stockage seule.
- 3.2 livrée : le Backlog est dérivé (une Task cochée avant aujourd'hui sort) ; la purge de 3.3 doit donc supprimer la Task avec son entrée cochée (E03-REQ-40), sinon elle réapparaît. Entrées automatiques : deviceId 'auto', addedAt 0, updatedAt = début du jour de Paris. La création des habitudes ne crée rien si le journal contient une entrée d'un jour futur (horloge reculée).
