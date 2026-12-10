---
tracker_id: ""
type: initiative
title: "Rester focus sur la journée, encouragé à chaque case, sur tous mes appareils"
sources:
  - _bmad-output/brief-daybyday-v2/brief-daybyday-v2.md
  - _bmad-output/research-sync-et-push-gratuits-daybyday/research-sync-et-push-gratuits-daybyday.md
companions:
  - _bmad-output/arch-daybyday-v2/arch-daybyday-v2.md
  - _bmad-output/design-system/DESIGN.md
  - _bmad-output/design-system/EXPERIENCE.md
  - _bmad-output/design-system/.working/screens-2.html
okrs: [OKR-1, OKR-2, OKR-3, OKR-4, OKR-5]
risk: high
---

# Rester focus sur la journée, encouragé à chaque case, sur tous mes appareils

## Description

DayByDay V2 transforme la liste de tâches de la V1 en un outil de focus quotidien : Today ne montre que la journée, chaque case cochée est encouragée, deux rappels évitent l'oubli, un Suivi donne la vue semaine ou mois, et la même liste suit l'utilisateur sur Android, iPad et PC, sans compte Google et sans frais. Source : le [brief](../brief-daybyday-v2/brief-daybyday-v2.md).

## Outcome

Le créateur, seul utilisateur, ouvre l'app chaque jour, voit seulement sa journée, la coche en étant encouragé, et retrouve la même liste sur ses trois appareils.

## OKRs

Seuil unique tiré du brief ; Passable et Excellent non définis.

| ID | Measure | Baseline | Passable | Good | Excellent | How Measured | Owning Children |
| --- | --- | --- | --- | --- | --- | --- | --- |
| OKR-1 | Jours d'ouverture consécutifs | usage faible en V1 | — | ouverte chaque jour pendant 3 semaines | — | constat du créateur | E02 |
| OKR-2 | Jours cochés avant le rappel du soir | inconnu | — | au moins 80 % des jours | — | constat du créateur sur 3 semaines | E02, E07 |
| OKR-3 | Ponctualité des rappels | aucun rappel | — | 9 h et 17 h 50 à ± 10 min sur Android | — | essai de 3 jours puis usage | E07 |
| OKR-4 | Délai de synchronisation | aucune synchro | — | moins de 10 s avec réseau, sans perte hors-ligne | — | test à trois appareils | E06 |
| OKR-5 | Coût mensuel | 0 € | — | 0 €, sans carte bancaire | — | relevé des comptes | E06, E07 |

## Capabilities

| ID | Capability / Workstream | Owning Children | OKRs Moved |
| --- | --- | --- | --- |
| E01 | Nouvelle charte graphique appliquée aux écrans existants (thème Auto, Lucide, bento, navigation à trois destinations) | E01 | — |
| E02 | Today focalisé, encouragements à chaque case et célébration de fin de journée | E02 | OKR-1, OKR-2 |
| E03 | Journal par jour en local, migration des données V1 et règles du Backlog calculées | E03 | — |
| E04 | Écran Suivi (semaine, mois, un an d'historique) | E04 | — |
| E05 | Tuile « Et celle-là ? » | E05 | — |
| E06 | Synchronisation multi-appareils par code secret, serveur gratuit | E06 | OKR-4, OKR-5 |
| E07 | Rappels de 9 h et 17 h 50 sur Android | E07 | OKR-2, OKR-3, OKR-5 |

## Invariants

- **INV-1 — Today du jour :** Today shall afficher uniquement les éléments de la date courante (Europe/Paris), sans élément d'un autre jour.
- **INV-2 — Aucun tri :** L'app shall conserver l'ordre de création des éléments de l'utilisateur, sans tri automatique.
- **INV-3 — Hors-ligne :** L'app shall permettre d'ajouter, cocher et retirer des éléments sans réseau.
- **INV-4 — Accessibilité :** Chaque écran shall respecter les contrastes WCAG AA et des cibles tactiles d'au moins 44 × 44 px.
- **INV-5 — Mouvement réduit :** IF le système demande un mouvement réduit, THEN l'app shall supprimer les confettis et garder le bandeau textuel.
- **INV-6 — Ton :** L'app shall ne jamais afficher de série (streak), de score ni de rouge d'échec.
- **INV-7 — Code secret :** Le serveur shall ne jamais journaliser le code de synchronisation ni le recevoir dans une URL.
- **INV-8 — Gratuité :** La solution shall fonctionner sans frais et sans carte bancaire.

## Done when

- Les 7 capacités fonctionnent sur la version déployée, chacune avec ses critères d'acceptation passés (OKR-1 à OKR-5 mesurés sur 3 semaines d'usage).
- Une case cochée sur un appareil apparaît sur les deux autres en moins de 10 s, et un retour hors-ligne ne perd rien (OKR-4).
- Les rappels de 9 h et 17 h 50 arrivent sur l'Android pendant 3 jours consécutifs à ± 10 min (OKR-3).
- Les données de la V1 sont reprises sans perte (INV-3, E03).
- Aucun écran ne contient d'erreur de contraste AA ni de cible sous 44 px (INV-4).

## Boundaries

- Non-goal : priorités, tags, projets, séries, scores, partage avec d'autres personnes, comptes avec mot de passe, vue calendrier de plusieurs jours sur Today.
- Non-goal : notifications sur iPad ou PC (rappels sur Android seulement).
- Touch point : Angular Material 19 conservé et restylé par les tokens ; owner : E01.

## References

- brief — `_bmad-output/brief-daybyday-v2/brief-daybyday-v2.md`
- architecture — `_bmad-output/arch-daybyday-v2/arch-daybyday-v2.md` (AD-1 à AD-9, plan de validation)
- design — `_bmad-output/design-system/DESIGN.md`, `_bmad-output/design-system/EXPERIENCE.md`
- research — `_bmad-output/research-sync-et-push-gratuits-daybyday/research-sync-et-push-gratuits-daybyday.md`

## Notes

- Assumption : seuils de réussite proposés par Mary dans le brief, non encore confirmés par le créateur.
- Assumption : les chiffres de quotas Cloudflare ne sont pas vérifiés sur les pages officielles ; le spike de E06 les teste.
- Decision (2026-12-10) : textes d'encouragement et confettis validés par le créateur, rédaction déléguée à Sally ; Angular Material conservé.
- Decision (2026-12-10) : ordre approuvé par le créateur, avec la preuve technique du serveur lancée tout de suite en parallèle du lot 1. Seuls le lot 1 et la preuve technique sont détaillés maintenant (recommandation Sofia pour Amelia : des critères d'acceptation frais, lot par lot). Brief, recherche, architecture et charte restent à leur place.
