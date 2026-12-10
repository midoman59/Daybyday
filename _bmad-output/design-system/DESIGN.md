---
name: DayByDay
description: Application de tâches à deux espaces (Backlog, Today). Bento Grid minimaliste, indigo nuit, mode sombre natif qui suit le téléphone, icônes Lucide. Aucune gamification.
status: final
colors:
  # Tier 1 — primitives (indigo + neutres teintés)
  indigo-50: '#E7E8FD'
  indigo-600: '#4F46E5'
  indigo-800: '#3730A3'
  indigo-300: '#8B93FF'
  indigo-200: '#C7CBFF'
  indigo-900: '#252B55'
  # Tier 2 — sémantiques, thème clair
  background: '#F5F6FC'
  tile: '#FFFFFF'
  ink: '#12142B'
  ink-muted: '#585E80'
  border: '#E3E5F2'
  primary: '#4F46E5'
  on-primary: '#FFFFFF'
  primary-soft: '#E7E8FD'
  on-primary-soft: '#3730A3'
  # Tier 2 — sémantiques, thème sombre
  background-dark: '#0A0C16'
  tile-dark: '#131728'
  ink-dark: '#E8EAFB'
  ink-muted-dark: '#9AA1C9'
  border-dark: '#222744'
  primary-dark: '#8B93FF'
  on-primary-dark: '#0A0C16'
  primary-soft-dark: '#252B55'
  on-primary-soft-dark: '#C7CBFF'
  # Suivi (cases de jours) — thème clair / sombre
  track-partial: '#9DA3F0'
  track-line: '#8A90B4'
  track-partial-dark: '#4A52A8'
  track-line-dark: '#6E75A6'
typography:
  display:
    fontFamily: 'Plus Jakarta Sans'
    fontSize: 32px
    fontWeight: 700
    lineHeight: 1.1
    letterSpacing: -0.02em
  title:
    fontFamily: 'Plus Jakarta Sans'
    fontSize: 20px
    fontWeight: 700
    lineHeight: 1.25
  body:
    fontFamily: 'Plus Jakarta Sans'
    fontSize: 16px
    fontWeight: 500
    lineHeight: 1.4
  meta:
    fontFamily: 'Plus Jakarta Sans'
    fontSize: 13px
    fontWeight: 600
    lineHeight: 1.3
rounded:
  sm: 12px
  md: 16px
  lg: 24px
  full: 9999px
spacing:
  '1': 4px
  '2': 8px
  '3': 12px
  '4': 16px
  '5': 24px
  '6': 32px
components:
  tile:
    backgroundColor: '{colors.tile}'
    textColor: '{colors.ink}'
    rounded: '{rounded.lg}'
    padding: '{spacing.4}'
  tile-hero:
    backgroundColor: '{colors.primary}'
    textColor: '{colors.on-primary}'
    rounded: '{rounded.lg}'
    padding: '{spacing.4}'
  tile-action:
    backgroundColor: '{colors.primary-soft}'
    textColor: '{colors.on-primary-soft}'
    rounded: '{rounded.lg}'
    padding: '{spacing.4}'
  button-primary:
    backgroundColor: '{colors.primary}'
    textColor: '{colors.on-primary}'
    rounded: '{rounded.full}'
    height: 52px
  cell-day:
    textColor: '{colors.ink}'
    rounded: '{rounded.sm}'
    size: 'carré, 1 colonne sur 7'
  chip-day:
    backgroundColor: '{colors.tile}'
    textColor: '{colors.ink}'
    rounded: '{rounded.full}'
    size: 48px
---

## Brand & Style

DayByDay est un carnet du quotidien : un endroit pour vider sa tête (Backlog) et un autre pour choisir sa journée (Today). La V2 garde la règle de la V1 — la simplicité est le produit — et la traduit en **Bento Grid + Minimalisme** : quelques tuiles aux coins arrondis, chacune avec une seule fonction, posées sur un fond calme. Pas de gradient, pas d'ombre décorative, pas de gamification.

L'identité tient en trois choses : un **indigo** franc comme seule couleur de marque, des **tuiles** qui structurent l'écran, et un **mode sombre de première classe** (bleu-nuit profond, pas un gris inversé). Le ton visuel est posé et fiable, jamais « fête » : cocher une tâche doit être satisfaisant, pas spectaculaire.

## Colors

Un seul accent, l'indigo. Tout le reste est un neutre légèrement teinté de bleu pour rester cohérent avec lui.

- **Background** (`#F5F6FC` clair / `#0A0C16` sombre) : le fond de page, derrière les tuiles.
- **Tile** (`#FFFFFF` / `#131728`) : surface des tuiles ; se détache du fond par la teinte et un filet de 1 px.
- **Ink** (`#12142B` / `#E8EAFB`) : texte principal. **Ink-muted** (`#585E80` / `#9AA1C9`) : texte secondaire, dates, jours d'habitude.
- **Primary** (`#4F46E5` / `#8B93FF`) : tuile héros, bouton principal, case cochée, anneau de progression, focus. Texte dessus : **on-primary** (`#FFFFFF` / `#0A0C16`).
- **Primary-soft** (`#E7E8FD` / `#252B55`) avec **on-primary-soft** (`#3730A3` / `#C7CBFF`) : tuiles d'action, pastilles de jours sélectionnées, éléments actifs discrets.
- **Border** (`#E3E5F2` / `#222744`) : filet de 1 px des tuiles et séparateurs de liste.

Tous les couples texte/fond de cette palette passent WCAG AA en clair comme en sombre (vérifiés par script sur 7 couples × 2 thèmes). En sombre, l'accent s'éclaircit (`#8B93FF`) et le texte sur l'accent devient foncé : ne jamais réutiliser la valeur claire en sombre.

À éviter : un deuxième accent (le rouge n'existe que pour une suppression destructive confirmée, jamais en fond de tuile), les dégradés, les teintes de statut par tuile.

## Typography

**Plus Jakarta Sans** variable, auto-hébergée (Fontsource, sous-ensemble latin, ~27 Ko, mise en cache par le service worker donc disponible hors-ligne). Repli : `system-ui, sans-serif`.

- `display` 32/700 — un seul usage par écran : le titre de la tuile héros (« Aujourd'hui »).
- `title` 20/700 — titres d'écran secondaires (« Backlog », « Nouvel élément »).
- `body` 16/500 — noms des tâches et champs.
- `meta` 13/600 — date, jours d'une habitude, compteurs, libellés d'action.

Pas de majuscules forcées, pas de 4ᵉ taille. Une tâche cochée est barrée et passe en `ink-muted` ; ne jamais modifier sa taille.

## Layout & Spacing

Échelle 4 / 8 / 12 / 16 / 24 / 32 px. Écart entre tuiles : **12 px**. Padding interne d'une tuile : 16 px. Marges d'écran : 16 px.

**Grille bento.** Mobile : 2 colonnes (≤ 599 px). Une tuile occupe 1 ou 2 colonnes, jamais plus d'une fonction. Tablette/bureau (≥ 600 px) : 4 colonnes, contenu centré, largeur maximale 960 px ; la liste principale passe sur 2 colonnes de large, les tuiles d'action se placent à côté. Les tuiles s'ordonnent par fonction (progression → liste → actions), **jamais en triant les éléments de l'utilisateur** : l'ordre des éléments est celui du carnet.

Navigation : pilule flottante en bas (Today, Backlog), centrée, avec marge de sécurité (`env(safe-area-inset-bottom)`) ; le contenu garde 96 px de marge basse pour ne pas passer dessous.

Cibles tactiles : **44 × 44 px minimum** partout (case 44 px de zone pour 28 px visibles, boutons-icône 44 px, pastilles de jours 48 px).

## Elevation & Depth

Aucune élévation sur les tuiles : la hiérarchie vient de la teinte (`tile` sur `background`) et d'un filet de 1 px. Seule exception : la pilule de navigation flottante, avec une ombre diffuse unique (`0 8px 24px` à 12 % d'opacité de `ink` en clair ; en sombre, un filet `border` suffit, sans ombre). Pas d'ombre au survol ni à l'appui : l'état « appuyé » est un léger assombrissement de la teinte.

## Shapes

- `rounded/lg` 24 px : toutes les tuiles. « Quelques cartes arrondies » : c'est la seule forme de grande surface.
- `rounded/md` 16 px : éléments internes à une tuile (champs, rangée de liste en survol/focus).
- `rounded/sm` 12 px : petits éléments (badges, chips de filtre internes).
- `rounded/full` : boutons principaux, pastilles de jours, case à cocher circulaire, navigation flottante.

Les icônes et illustrations suivent les rayons de leur conteneur.

## Components

- **Tuile héros (Today)** — fond `primary`, texte `on-primary`. Date en `meta`, « Aujourd'hui » en `display`, anneau de progression `n/total` à droite (fond de l'anneau : `on-primary` à 25 %). Occupe 2 colonnes. Une seule par écran.
- **Tuile liste** — `tile`, filet `border`, rangées séparées par un filet. Rangée : case (cercle 28 px, bordure 2 px `ink-muted` ; cochée = fond `primary`, icône `check` en `on-primary`), nom en `body` (barré + `ink-muted` si fait), icône `repeat` 16 px pour une habitude, bouton « retirer » (`x`, 44 px) à droite. Occupe 2 colonnes.
- **Tuile d'action** — `primary-soft`, texte `on-primary-soft`, icône 24 px + libellé `meta`/`body`. 1 colonne chacune (« Nouvelle tâche », « Depuis le backlog » avec compteur). Un appui ouvre le composeur en ligne ou la feuille de choix.
- **Bouton principal** — pilule 52 px, `primary` / `on-primary`, icône optionnelle. Un seul par écran (ex. « Enregistrer »).
- **Bouton flottant « + » (Backlog)** — cercle 52 px, `primary`, icône `plus` 24 px, dans l'en-tête de la liste.
- **Champ de recherche** — pilule `tile` avec filet, icône `search` 20 px, 44 px de haut.
- **Filtres Tâches / Habitudes** — deux tuiles-pastilles ; actif = `primary-soft` + `on-primary-soft`.
- **Sélecteur de jours** — 7 pastilles rondes 48 px (L M M J V S D) ; sélectionnée = `primary` / `on-primary`, sinon `tile` + filet. Sous 380 px de large : 4 + 3 sur deux lignes (container query).
- **Bascule Tâche / Habitude** — segmented en pilule, hauteur 44 px, segment actif = `primary-soft`.
- **Navigation flottante** — pilule `tile` avec ombre unique ; trois destinations (`calendar-days` = Today, `inbox` = Backlog, `chart-no-axes-column` = Suivi), actif = `primary-soft` + libellé visible. Les réglages s'ouvrent par l'icône `settings` de l'en-tête.
- **Tuile « Et celle-là ? »** — `tile` avec filet. Icône `lightbulb` 16 px + libellé `meta` en `ink-muted`, nom de l'idée en `title`, ancienneté en `meta`, puis trois actions sur une ligne : « Aujourd'hui » (pilule primaire), « Garder » et « Jeter » (pilules neutres). Une seule par jour ; disparaît une fois traitée. 2 colonnes.
- **Cases du Suivi** — carré arrondi `rounded/sm`, 7 par ligne, écart 8 px (6 px sous 380 px). Trois états distingués par la **forme**, jamais par la couleur seule : *complète* = plein `primary` + `check` ; *en partie* = rayures diagonales `track-partial` avec bordure `primary` + « ½ » ; *pas faite* = vide, bordure 2 px `track-line`. Jour à venir : bordure en tirets à 35 % d'opacité ; aujourd'hui : anneau `primary` décalé de 2 px. Légende toujours visible ; chaque case a un libellé accessible (« mardi 8 : en partie »). **Pas de rouge.**
- **Bascule Semaine / Mois** — segmented en pilule, 44 px, même style que la bascule Tâche / Habitude.
- **Interrupteur** — piste 52 × 32 px, zone tactile 44 px ; actif = `primary`.
- **Pastille d'état** — pilule 32 px, filet `border`, icône Lucide 16 px + texte : *Synchronisé* (`cloud-check`), *Hors-ligne · sera synchronisé* (`wifi-off`), *Synchronisation en pause* (`cloud-off`, texte `warn`). Jamais de bannière plein écran.
- **Bandeau de fin de journée** — tuile `primary` pleine largeur sous la tuile héros : icône `party-popper`, « Journée terminée — bravo ! ».
- **Bulle d'encouragement** — pilule flottante `ink` sur `background`, au-dessus de la navigation, visible 1,8 s, annoncée en `aria-live="polite"`.
- **Code de synchronisation** — police monospace 20/700, QR 128 px sur fond blanc (aussi en sombre, pour rester lisible par un scanner), boutons « Copier » et « Générer un nouveau code ».

## Icons

**Lucide** uniquement (`lucide-angular`), trait **1,75 px**, tailles 16 / 20 / 24 px, `currentColor`. Jeu retenu : `calendar-days`, `inbox`, `plus`, `search`, `check`, `x`, `repeat`, `pencil`, `trash-2`, `arrow-left`, `sun`, `moon`, `monitor`, `lightbulb`, `chart-no-axes-column`, `bell`, `bell-off`, `key-round`, `copy`, `rotate-ccw`, `cloud-check`, `cloud-off`, `wifi-off`, `party-popper`, `sparkles`, `archive`. Jamais d'icône seule sans nom accessible (`aria-label`). Pas de remplissage, pas de mélange avec une autre famille d'icônes.

## Motion

Courte et fonctionnelle : 150–200 ms, courbe `ease-out`. **Célébration de fin de journée** : quand la dernière case est cochée, une pluie de confettis aux teintes d'indigo dure ~3 s ; avec `prefers-reduced-motion` elle est remplacée par le seul bandeau « Journée terminée ». Cocher : la case se remplit, le texte se barre, l'anneau avance (200 ms). Ajout/retrait : la rangée apparaît ou se replie en hauteur (180 ms). Changement de thème : fondu des couleurs 200 ms. `prefers-reduced-motion: reduce` supprime tout sauf les changements d'état instantanés.

## Do's and Don'ts

**À faire**
- Une fonction par tuile ; une tuile héros par écran.
- Réserver l'indigo plein à l'action principale et à l'état « fait ».
- Distinguer les états du Suivi par la forme (plein, rayé, vide), pas seulement par la couleur.
- Concevoir le sombre en même temps que le clair, avec ses propres valeurs d'accent.
- Garder l'ordre des éléments de l'utilisateur (du plus ancien au plus récent) ; ne jamais trier en douce.
- Vérifier AA et les cibles 44 px à chaque nouveau composant.

**À éviter**
- Ombres décoratives, dégradés, deuxième couleur d'accent.
- Rouge ou toute teinte « alerte » dans le Suivi (aucun jour n'est puni).
- Badges de série (streaks), scores, compteurs de culpabilité ; la célébration n'a lieu qu'une fois, à la fin de la journée.
- Tuiles de tailles arbitraires sans fonction distincte (le bento n'est pas un collage).
- Icônes hors Lucide, ou icône seule sans libellé accessible.
- Réutiliser les valeurs claires en mode sombre.
