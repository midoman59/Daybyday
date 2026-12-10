---
id: 1
type: story
title: "L'app s'ouvre dans la nouvelle charte, clair et sombre"
parent: epic-nouvelle-charte
covers: [E01-REQ-01, E01-REQ-02, E01-REQ-03, E01-REQ-04, E01-REQ-05]
invariants: [INV-3, INV-4]
context: [_bmad-output/design-system/DESIGN.md, _bmad-output/design-system/EXPERIENCE.md, _bmad-output/design-system/.working/screens-2.html, daybyday-web/src/styles.scss]
after: []
refined: true
hitl: false
risk: medium
---

# L'app s'ouvre dans la nouvelle charte, clair et sombre

## Description

Les couleurs, la police, les icônes Lucide et le thème Auto, Clair ou Sombre de la charte remplacent le thème noir et blanc, avec un écran Réglages › Apparence. Les écrans gardent leur disposition actuelle ; la story suivante les refait en tuiles.

## Requirements

- **E01-REQ-01 — Thème Auto :** WHEN l'app s'ouvre, elle shall appliquer le thème clair ou sombre du système, sauf choix manuel enregistré.
- **E01-REQ-02 — Choix manuel :** WHEN l'utilisateur choisit Auto, Clair ou Sombre dans Réglages › Apparence, l'app shall appliquer ce thème sans rechargement et le retenir.
- **E01-REQ-03 — Tokens :** Chaque écran shall utiliser les couleurs, rayons, espacements et typographies de `DESIGN.md`, avec des valeurs distinctes en sombre.
- **E01-REQ-04 — Police hors-ligne :** L'app shall servir Plus Jakarta Sans depuis ses propres fichiers, disponibles hors-ligne.
- **E01-REQ-05 — Icônes :** L'app shall afficher uniquement des icônes Lucide, avec un nom accessible pour toute icône seule.
- **E01-REQ-03a — Contrastes :** IF un couple texte/fond de la palette passe sous AA, THEN le build shall échouer ou le test de contraste shall le signaler.

## Invariants & Boundaries

- Binding invariants : `INV-3` (hors-ligne), `INV-4` (accessibilité).
- Must not change : les règles de contenu de la V1 (Task, Habit, Backlog, Today), le stockage `daybyday.state`, le routage par hash.
- Hors périmètre : la disposition en tuiles (story 2), les messages d'encouragement, le Suivi.

## Verification

| Case / ID | Input / Condition | Expected Observable Output | Check Method |
| --- | --- | --- | --- |
| E01-REQ-01 | Téléphone en mode sombre, aucun choix manuel | L'app s'ouvre en sombre avec les valeurs sombres de `DESIGN.md` | Test d'interface avec `prefers-color-scheme: dark` |
| E01-REQ-02 | Choix « Clair » puis rechargement | Le thème clair reste appliqué | Test d'interface |
| E01-REQ-03 | Inspection des couleurs de fond, texte, accent | Valeurs égales aux tokens clair et sombre | Test de styles calculés |
| E01-REQ-03a | Les 7 couples de texte × 2 thèmes | Tous ≥ 4,5 : 1 (texte) | Script de contraste |
| E01-REQ-04 | Mode avion après un premier chargement | La police Plus Jakarta Sans s'affiche | Test hors-ligne dans le navigateur |
| E01-REQ-05 | Recherche de Material Symbols dans le rendu | Aucune ; toute icône seule a un `aria-label` | Test d'interface |

Verify : sur l'app installée, passer le téléphone en sombre puis en clair change le thème, Réglages › Apparence permet de forcer l'un ou l'autre, et le tout fonctionne en mode avion.

## References

- parent — `_bmad-output/initiative-daybyday-v2/tickets/epic-nouvelle-charte/epic-nouvelle-charte.md`, section Requirements
- design — `_bmad-output/design-system/DESIGN.md` (Colors, Typography, Icons), `_bmad-output/design-system/EXPERIENCE.md#foundation`
- maquette — `_bmad-output/design-system/.working/screens-2.html`

## Notes

- Assumption : Réglages est un écran minimal (Apparence seulement) ; le lot synchronisation y ajoutera ses blocs.
