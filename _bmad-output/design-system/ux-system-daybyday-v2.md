---
title: "DayByDay V2 — Système UX"
template: ux-system
label: "System UX Design"
version: 1.0.0
category: ux-product
companions: [DESIGN.md, EXPERIENCE.md]
status: final
created: "2026-12-10"
updated: "2026-12-10"
sources:
  - "Brief utilisateur de la session (contraintes de style V2)"
  - "../../daybyday-web/src/styles.scss"
  - "../../daybyday-web/src/app/features/today/today.component.html"
  - "../../daybyday-web/src/app/features/backlog/backlog.component.html"
  - "../../daybyday-web/src/app/features/backlog/item-edit/item-edit.component.html"
  - "../../daybyday-web/src/app/shared/day-picker/day-picker.component.html"
---

# DayByDay V2 — Système UX

## Table of Contents

- [Design brief and foundation](#design-brief-and-foundation)
- [Visual identity and tokens](#visual-identity-and-tokens)
- [Information architecture](#information-architecture)
- [Component and state patterns](#component-and-state-patterns)
- [Interaction and accessibility](#interaction-and-accessibility)
- [Key system flows](#key-system-flows)
- [Artifacts and handoffs](#artifacts-and-handoffs)
- [Open questions](#open-questions)

## Design brief and foundation

**Produit.** DayByDay est une PWA à deux espaces : **Backlog** (« je vide ma tête », liste permanente de Tasks et d'Habits) et **Today** (« je choisis ma journée »). Principe V1 conservé : la simplicité est le produit — ni priorité, ni score, ni historique, ni classement automatique.

**Pile existante.** Angular 19, Angular Material 19 (thème Material 3 noir/blanc « bullet journal », papier `#faf8f3`, encre `#171717`), Material Symbols, Roboto, stockage `localStorage`, déploiement GitHub Pages. Quatre écrans : Today, Today › Ajouter depuis le backlog, Backlog, Édition d'un élément.

**Contraintes imposées par l'utilisateur (reprises telles quelles).** Bento Grid + Minimalism · structure en Bento Grid · design minimaliste · quelques cartes arrondies · mode sombre natif · couleur principale bleu/violet · icônes simples Lucide.

**Cadre.** Mobile d'abord (PWA installée) ; le bureau étend la même grille. Posture : refonte de la couche visuelle existante, sans kit de marque hérité (`design_system` BMAD vide). Les contrats sont [`DESIGN.md`](DESIGN.md) (tokens visuels) et [`EXPERIENCE.md`](EXPERIENCE.md) (architecture, comportements, états).

**Décisions de cadrage proposées (à confirmer par l'utilisateur).**

- **FND-1 — Tuiles par fonction, jamais par tri :** les tuiles bento portent des fonctions différentes (progression, liste, actions). Elles ne classent ni ne regroupent automatiquement les éléments de l'utilisateur, conformément à la règle V1 « aucun classement automatique ».
- **FND-2 — Sombre natif = suit le téléphone :** le thème suit `prefers-color-scheme` par défaut, avec un choix manuel Clair / Sombre / Auto. Confirmé par l'utilisateur (Auto = suit le téléphone).
- **FND-3 — Typographie :** Plus Jakarta Sans variable, auto-hébergée via Fontsource (27 Ko, mise en cache par le service worker, donc disponible hors-ligne). [ASSUMPTION: aucune police imposée par l'utilisateur]
- **FND-4 — Icônes :** Lucide, trait 1,75 px, tailles 16 / 20 / 24 px, via `lucide-angular` (compatible Angular 13 → 21).
- **FND-5 — Lisibilité :** contrastes WCAG AA vérifiés sur tous les couples de texte, clair et sombre ; cibles tactiles ≥ 44 px mesurées. [ASSUMPTION: pas de norme d'accessibilité formelle au-delà de ce plancher]

## Visual identity and tokens

**Direction retenue : Indigo nuit** (choix de l'utilisateur), mode sombre **Auto** (suit le téléphone, choix manuel Clair / Sombre / Auto). Comparaison des quatre directions : [`.working/color-themes-1.html`](.working/color-themes-1.html). Tokens, grille bento, formes, composants, icônes Lucide et mouvement : voir [`DESIGN.md`](DESIGN.md). FND-2 est confirmé ; FND-3 à FND-5 restent des hypothèses à confirmer à l'implémentation.

## Information architecture

Deux espaces (Today, Backlog) reliés par une navigation flottante ; écrans secondaires empilés sur un niveau. Détail et règles de contenu V1 : [`EXPERIENCE.md`](EXPERIENCE.md#information-architecture).

## Component and state patterns

Composants comportementaux et états (vide, tout fait, changement de jour, suppression, données illisibles, hors-ligne) : [`EXPERIENCE.md`](EXPERIENCE.md#component-patterns) et [`EXPERIENCE.md`](EXPERIENCE.md#state-patterns). Visuels : [`DESIGN.md`](DESIGN.md#components).

## Interaction and accessibility

Appui pour agir, raccourcis clavier bureau, motion réduite, AA et cibles ≥ 44 px : [`EXPERIENCE.md`](EXPERIENCE.md#interaction-primitives) et [`EXPERIENCE.md`](EXPERIENCE.md#accessibility-floor).

## Key system flows

Quatre parcours avec Léa : choisir sa journée, vider sa tête, changement de jour, thème sombre — [`EXPERIENCE.md`](EXPERIENCE.md#key-flows).

## Artifacts and handoffs

| Fichier | Contenu | État |
|---|---|---|
| [`.working/color-themes-1.html`](.working/color-themes-1.html) | Comparaison interactive de 4 directions, clair/sombre, écrans Today / Backlog / Édition | direction Indigo nuit retenue |
| [`.working/screens-2.html`](.working/screens-2.html) | Maquette interactive des nouveaux écrans : Today avec encouragements et fin de journée, tuile « Et celle-là ? », Suivi semaine/mois, Réglages (rappels, synchronisation), premier lancement ; clair/sombre | validée (textes et animations délégués à Sally) |

Les contrats `DESIGN.md` et `EXPERIENCE.md` l'emportent sur toute maquette en cas de conflit.

## Open questions

- ~~OQ-1 — Angular Material~~ : conservé, restylé par les tokens (décision de l'utilisateur).
- ~~OQ-2 — Périmètre produit~~ : absorbé par la V2 (Suivi, Réglages, synchronisation, « Et celle-là ? », rappels) ; voir le brief et l'architecture.
