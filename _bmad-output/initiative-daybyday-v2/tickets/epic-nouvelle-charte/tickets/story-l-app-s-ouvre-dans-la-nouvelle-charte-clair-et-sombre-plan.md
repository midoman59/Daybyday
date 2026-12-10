---
title: "L'app s'ouvre dans la nouvelle charte, clair et sombre"
type: feature
ticket: story-l-app-s-ouvre-dans-la-nouvelle-charte-clair-et-sombre
created: '2026-12-10'
status: built
baseline_revision: 'd5f05c7f41bbc69612594b0e7ee4e9bbfcbdd40a'
route: full
route_source: auto
risk: medium
review: quick
review_source: pinned
lenses_ran: []
review_loop_iteration: 0
context: [_bmad-output/design-system/DESIGN.md, _bmad-output/design-system/EXPERIENCE.md, _bmad-output/design-system/.working/screens-2.html, daybyday-web/src/styles.scss]
---

<frozen-after-approval reason="human-owned intent — do not modify unless human renegotiates">

## Intent

**Traces:** E01-REQ-01, E01-REQ-02, E01-REQ-03, E01-REQ-03a, E01-REQ-04, E01-REQ-05, INV-3, INV-4

**Problem:** L'app est en noir et blanc, Roboto, Material Symbols chargés depuis Google Fonts (donc absents hors-ligne), sans thème sombre ni réglage d'apparence.

**Approach:** Poser les tokens Indigo nuit (clair/sombre) sur les variables `--mat-sys-*` et des variables CSS `--dbd-*`, un `ThemeService` (Auto/Clair/Sombre, clé `localStorage` dédiée), un écran Réglages › Apparence ouvert depuis l'en-tête, Plus Jakarta Sans auto-hébergée (latin) et Lucide à la place de Material Symbols. Les écrans gardent leur disposition.

## Boundaries & Constraints

**Always:** INV-3 (tout fonctionne hors-ligne, police et icônes comprises, servies par ngsw). INV-4 (contrastes AA, cibles >= 44 px des boutons-icône). Toute icône seule porte un `aria-label`. Le choix de thème vit sous `daybyday.theme`, jamais dans `daybyday.state`.

**Never:** Disposition en tuiles, navigation flottante (story 2). Encouragements, journal, Suivi, synchronisation, rappels. Changer le modèle de données, le stockage `daybyday.state`, le routage par hash ou le comportement V1. Garder Roboto, Material Symbols ou `mat-icon`.

## I/O & Edge-Case Matrix

| ID | Scenario | Input / State | Expected Output / Behavior | Error Handling |
|----|----------|--------------|---------------------------|----------------|
| E01-REQ-01 | Ouverture, aucun choix | `prefers-color-scheme: dark`, clé absente | Tokens sombres appliqués | — |
| E01-REQ-02 | Choix Clair puis rechargement | Réglages › Apparence › Clair | Clair appliqué sans rechargement, clé `daybyday.theme` = `light`, toujours clair après rechargement | Valeur stockée inconnue : traitée comme Auto |
| E01-REQ-02 | Retour à Auto | Choix Auto | Clé retirée, le thème suit le système | `localStorage` indisponible : le choix vaut pour la session |
| E01-REQ-03 | Styles calculés | Fond, texte, accent | Égaux aux tokens clair et sombre de `DESIGN.md` | — |
| E01-REQ-03a | 7 couples × 2 thèmes | Script de contraste | Tous >= 4,5:1 (3:1 pour primary/tile, UI) | Échec : le script sort en erreur |
| E01-REQ-04 | Hors-ligne après premier chargement | Contexte hors-ligne | Plus Jakarta Sans rendue | — |
| E01-REQ-05 | Recherche de Material Symbols | Rendu complet | Aucune ; chaque icône seule a un `aria-label` | — |

</frozen-after-approval>

## Code Map

- `daybyday-web/src/styles.scss` -- thème actuel noir/blanc (`mat.theme` + surcharges), `.material-symbols-rounded`, Roboto : à remplacer par tokens, @font-face latin, rayons et espacements.
- `daybyday-web/src/index.html` -- liens Google Fonts (Roboto, Material Symbols) à retirer ; `theme-color` ; script court anti-flash.
- `daybyday-web/ngsw-config.json` -- groupe `assets` (lazy) couvre déjà `woff2` ; la police est préchargée par le CSS au premier rendu. Ajouter `woff2` au groupe `app` (prefetch) pour garantir le hors-ligne dès l'installation.
- `daybyday-web/src/app/app.routes.ts` -- ajouter la route `settings` (lazy, comme les autres).
- `daybyday-web/src/app/features/{today,backlog,backlog/item-edit,today/add}/*.html|ts` -- seuls usages de `material-symbols-rounded` et `MatIconModule`.
- `daybyday-web/src/app/shared/day-picker`, `item-edit.scss` -- styles lisant `--mat-sys-*` : suivent le thème sans changement de structure.
- `daybyday-web/src/app/core/services/day-by-day-store.service.ts` -- ne pas toucher.

## Tasks & Acceptance

**Execution:**
- [x] `daybyday-web/package.json` -- ajouter `lucide-angular` (1.0.0, pairs Angular 13–21) et `@fontsource-variable/plus-jakarta-sans`.
- [x] `daybyday-web/src/styles.scss` -- tokens clair/sombre, `@media (prefers-color-scheme: dark)` + `[data-theme]`, @font-face latin, typo, rayons, espacements, `color-scheme`.
- [x] `daybyday-web/src/app/core/services/theme.service.ts` + spec -- signal de préférence, persistance, `data-theme`, `theme-color`.
- [x] `daybyday-web/src/app/features/settings/settings.component.*` + route -- Apparence : trois choix Auto/Clair/Sombre (`sun`, `moon`, `monitor`), retour.
- [x] Écrans existants -- `mat-icon` et Material Symbols remplacés par `lucide-icon` ; icône `settings` dans l'en-tête de Today.
- [x] `daybyday-web/scripts/contrast.mjs` + `npm run test:contrast` -- 7 couples × 2 thèmes lus depuis les tokens du SCSS ; sortie non nulle sous AA.
- [x] `daybyday-web/e2e/theme.e2e.mjs` -- Playwright : sombre émulé, Clair persistant, aucune icône Material, police hors-ligne.
- [x] `daybyday-web/ngsw-config.json`, `src/index.html` -- cache hors-ligne de la police, retrait des polices distantes.

**Acceptance Criteria:**
- E01-REQ-01: WHEN l'app s'ouvre sans choix enregistré en `prefers-color-scheme: dark`, the app shall appliquer les valeurs sombres de `DESIGN.md`.
- E01-REQ-02: WHEN l'utilisateur choisit Auto, Clair ou Sombre, the app shall appliquer ce thème sans rechargement et le retenir sous `daybyday.theme`.
- E01-REQ-03: The app shall exposer les couleurs, rayons, espacements et typographies de `DESIGN.md` en variables, avec des valeurs distinctes en sombre.
- E01-REQ-03a: IF un couple de la palette passe sous AA, THEN le script de contraste shall échouer.
- E01-REQ-04: WHILE hors-ligne après un premier chargement, the app shall afficher Plus Jakarta Sans.
- E01-REQ-05: The app shall n'afficher que des icônes Lucide, avec `aria-label` pour toute icône seule.
- INV-4: Chaque bouton-icône shall mesurer au moins 44 × 44 px.

## Implementation Notes

- Fichiers : tokens et police dans `styles.scss` ; `ThemeService` (clé `daybyday.theme`) ; écran `features/settings` (route `#/settings`, icône `settings` dans l'en-tête de Today) ; icônes Lucide dans les 4 écrans existants ; `scripts/contrast.mjs` (lit les maps `$light`/`$dark` du SCSS) ; `e2e/theme.e2e.mjs` (Playwright).
- Décisions : `@font-face` latin écrit à la main avec chemin relatif vers `node_modules` (les imports bare ou `~` échouent soit sous esbuild soit sous karma) ; `woff2` ajouté au groupe `app` (prefetch) de ngsw ; script anti-éclair dans `index.html` ; boutons-icône Material forcés à 44 px ; `lucide-angular` 1.0.0 (pairs Angular 13–21) compatible Angular 19.
- Revue : pas de sous-agent disponible pour la revue ; relecture du diff faite en ligne par l'implémentatrice.
- Reste pour la story suivante : tuiles, navigation flottante, rayons/ombres des composants ; les écrans gardent leur disposition V1.

## Plan Change Log

## Review Triage Log

## Design Notes

- Préférence `auto|light|dark` ; Auto = pas d'attribut `data-theme`, le CSS suit `prefers-color-scheme` ; Clair/Sombre = `data-theme` sur `<html>`. Un seul jeu de tokens sombres écrit deux fois (media + attribut) via mixin Sass.
- Décisions sans humain : clé `daybyday.theme` ; réglages à la route `#/settings` ; police sous le nom `Plus Jakarta Sans` en @font-face latin écrit à la main (les mixins Fontsource sont dépréciés) ; icônes importées une à une (arbre secoué) et enregistrées via `LucideAngularModule.pick`.
- `outline` Material = `ink-muted` (bordure des cases) ; `outline-variant` = `border`. L'erreur Material reste, avec sa variante sombre propre.

## Verification

**Commands:**
- `cd daybyday-web && npx ng build` -- expected: build de production sans erreur.
- `cd daybyday-web && npx ng test --watch=false --browsers=ChromeHeadlessNoSandbox` -- expected: tests verts.
- `cd daybyday-web && node scripts/contrast.mjs` -- expected: 14 lignes, ALL PASS.
- `cd daybyday-web && node e2e/theme.e2e.mjs` -- expected: tous les contrôles OK.
