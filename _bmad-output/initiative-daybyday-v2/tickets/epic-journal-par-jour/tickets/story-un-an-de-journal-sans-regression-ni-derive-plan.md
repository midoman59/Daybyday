---
title: 'Un an de journal sans régression ni dérive'
type: feature
ticket: 'story-un-an-de-journal-sans-regression-ni-derive'
created: '2026-12-11'
status: built
baseline_revision: '1a943c7b8aa9d2d3e6ae7777445a165a07f504a9'
route: full
route_source: auto
risk: medium
review: quick
review_source: pinned
lenses_ran: [adversarial-self-review]
review_loop_iteration: 0
context:
  - _bmad-output/arch-daybyday-v2/arch-daybyday-v2.md
  - daybyday-web/src/app/core/services/day-by-day-store.service.ts
---

<frozen-after-approval reason="human-owned intent — do not modify unless human renegotiates">

## Intent

**Traces:** E03-REQ-38, E03-REQ-39, E03-REQ-40, E03-REQ-41, E03-REQ-42, E03-REQ-43 ; INV-2, INV-3

**Problem:** Le journal grossit sans limite, alors que le suivi ne garde qu'un an (AD-2) ; une purge naïve ferait réapparaître au Backlog les Tasks cochées depuis longtemps (3.2 : le Backlog est dérivé des entrées). La parité avec la V1 n'est prouvée que sur quelques jours, et la reprise des données réelles du créateur n'a pas été essayée.

**Approach:** Le store purge à l'ouverture (et au changement de jour d'une app restée ouverte) les entrées et marqueurs de plus de 365 jours, en supprimant avec leur entrée les Tasks cochées qui, sinon, reviendraient au Backlog. La preuve : un test de propriété (200 scénarios de 400 jours, graine fixe) contre une copie de l'algorithme V1, un test de volume, une migration sur fixture V1 synthétique réaliste, et un script de contrôle pour la copie réelle (étape du créateur).

## Boundaries & Constraints

**Always:** INV-2 (aucun tri, ordre de création) ; INV-3 (sans réseau). Aucun changement visible : texte, style, écran, Backlog et Today affichés identiques avant et après la purge. `daybyday.state` jamais écrit. `daybyday.v2` ne s'écrit que si quelque chose a changé.

**Never:** purge côté serveur et synchronisation (lot 6) ; écran Suivi (lot 4) ; changer de stockage (IndexedDB) sans question à Winston ; commiter une donnée réelle du créateur ; modifier la tuile « Et celle-là ? » (lot 5) ; réintroduire un changement de jour exécuté.

## I/O & Edge-Case Matrix

| ID | Scenario | Input / State | Expected Output / Behavior | Error Handling |
|----|----------|--------------|---------------------------|----------------|
| E03-REQ-38 | Entrées anciennes | Entrées de J−364, J−365, J−366, J−400 | J−364 et J−365 gardées, J−366 et J−400 supprimées | — |
| E03-REQ-39 | Marqueurs | Éléments et entrées supprimés il y a 364 et 366 jours | Seuls ceux de 366 jours disparaissent, avec les entrées de l'élément purgé | — |
| E03-REQ-40 | Task cochée ancienne | Task cochée il y a 400 jours, Habit, Task non cochée | Task supprimée avec son entrée ; Habit et Task non cochée gardées ; Backlog identique avant et après | — |
| E03-REQ-40 | Task encore cachée | Task cochée J−400 et J−100 | Task gardée (toujours cachée), entrée J−400 supprimée | — |
| E03-REQ-38 | Prudence | Task cochée J−400 avec une ligne vivante aujourd'hui | Rien n'est supprimé pour cette Task | — |
| E03-REQ-41 | Parité | 200 scénarios aléatoires de 400 jours (ajouts, coches, retraits, suppressions, modifications d'habitude, jours manqués, relances) | À chaque ouverture et chaque action, Today (ordre, cases) et Backlog (ordre) égaux à ceux de l'algorithme V1 | — |
| E03-REQ-42 | Fixture réaliste | État V1 synthétique de 44 éléments, Today partiel | Tous les éléments et le Today, même ordre ; le lendemain et 18 mois plus tard, le Backlog de la V1 ; `daybyday.state` intact | — |
| E03-REQ-43 | Volume | 365 jours × 20 entrées, 200 éléments | Moins de 2 Mo (UTF-8), écriture et relecture sans erreur de quota, ouverture mesurée | Écriture refusée : état en mémoire, nouvelle tentative à l'action suivante (3.1) |
| INV-3 | Garde-fou d'horloge | Aucune activité de l'utilisateur depuis plus de 31 jours | Purge sautée ; reprise à la première action | — |
| INV-2 | Purge idempotente | 20 relances sans rien à purger | Texte de `daybyday.v2` identique octet pour octet | — |

</frozen-after-approval>

## Code Map

- `daybyday-web/src/app/core/services/journal-purge.ts` (nouveau) -- `purgeJournal(data, todayKey)` pure, `isPurgeUnsafe` (garde-fou), `RETENTION_DAYS` 365, `IDLE_GUARD_DAYS` 31.
- `daybyday-web/src/app/core/services/day-by-day-store.service.ts` -- `purgeOld()` appelée au constructeur (avant `ensureHabitEntries`) et dans `refreshDay` quand la date change ; `persist` seulement si quelque chose a changé.
- `daybyday-web/src/app/core/services/paris-date.ts` -- `shiftDateKey`, `daysBetweenKeys`.
- Tests : `journal-purge.spec.ts` (14), `v1-parity.spec.ts` (22 dont 20 lots de 10 scénarios), `journal-volume.spec.ts` (2), `v1-real-data.spec.ts` (6) + `v1-realistic.fixture.ts` (synthétique).
- `daybyday-web/e2e/v1-copy-check.mjs` -- contrôle de la copie réelle, hors dépôt.
- Ne pas toucher : écrans, styles, `journal-storage.ts` (`parseJournal`), `v1-migration.ts`, `daybyday.state`.

## Tasks & Acceptance

**Execution:**
- [x] `core/services/paris-date.ts` -- `shiftDateKey`, `daysBetweenKeys` -- REQ-38
- [x] `core/services/journal-purge.ts` -- purge pure et garde-fou -- REQ-38 à 40
- [x] `day-by-day-store.service.ts` -- purge à l'ouverture et au changement de date -- REQ-38 à 40
- [x] `journal-purge.spec.ts` -- cas de la matrice REQ-38 à 40, idempotence, V1 intact, garde-fou -- REQ-38 à 40
- [x] `v1-parity.spec.ts` -- copie de `rolloverIfNeeded` et des actions V1, 200 scénarios de 400 jours -- REQ-41
- [x] `journal-volume.spec.ts` -- taille, quota, ouverture mesurée, régime permanent -- REQ-43
- [x] `v1-realistic.fixture.ts`, `v1-real-data.spec.ts` -- migration sur fixture synthétique -- REQ-42
- [x] `e2e/v1-copy-check.mjs` -- script du créateur -- REQ-42
- [x] relecture adverse (perte de données, purge trop agressive, quota)
- [ ] **À FAIRE PAR LE CRÉATEUR (hitl)** -- ouvrir sa copie réelle de `daybyday.state` avec `v1-copy-check.mjs` puis contrôle visuel -- REQ-42

**Acceptance Criteria:**
- REQ-38 à 40: WHEN l'app s'ouvre sur un journal de plus d'un an, le Backlog et Today affichés shall être identiques à ceux calculés sur le journal non purgé.
- REQ-41: WHEN 200 scénarios de 400 jours sont rejoués avec la graine fixe, Today et Backlog shall égaler ceux de la copie de l'algorithme V1 à chaque étape.
- REQ-43: Un an à 20 entrées par jour shall occuper moins de 2 Mo.

## Implementation Notes

- Fichiers : voir Code Map. La purge est une fonction pure ; le store n'écrit qu'à un changement (idempotent, texte identique après relance).
- Parité : l'algorithme V1 est copié dans `v1-parity.spec.ts` (de `85df112`, date et jour de semaine en paramètres). Les scénarios rejouent des relances complètes (5 %), des jours manqués (10 %) et, une graine sur dix, une absence de 35 jours. Remplacer `localStorage` par une Map en mémoire dans ce test est voulu (vitesse) ; un `spyOn` retenait tous les arguments d'appel (des gigaoctets) : remplacement direct.
- Test de sensibilité : en désactivant volontairement la suppression de la Task (E03-REQ-40), la parité échoue dès le premier changement d'année (graine 188, jour 373) : le test détecte bien l'écart.
- Surprise : 7 300 entrées pèsent 1,41 Mo en UTF-8 (1,48 million de caractères) mais 2,82 Mo comptés en UTF-16 ; voir Décisions.
- Reste à la charge du créateur : la copie réelle (voir ci-dessous). Rien de réel n'est dans le dépôt ; le script refuse un fichier situé dans le dépôt.

### À faire par le créateur : copie réelle de `daybyday.state` (étape `hitl`)

1. Dans l'app **V1 déployée** : outils du navigateur (F12) › Application › Stockage local › `daybyday.state` ; copier la valeur (clic droit › Copy value) dans un fichier **hors du dépôt**, par exemple `~/v1-copie.json`. Si des noms sont privés, les remplacer avant de transmettre quoi que ce soit ; ne jamais coller ce fichier dans un ticket, un commit ou une conversation.
2. Dans le dépôt : `cd daybyday-web && npx ng build`, puis `NODE_PATH=<node_modules global> node e2e/v1-copy-check.mjs ~/v1-copie.json` (ajouter `--verbose` pour afficher les noms dans le terminal).
3. Le script charge l'app V2 construite avec la copie, compare Today et Backlog à ce que la V1 aurait affiché (changement de jour compris), vérifie `daybyday.state` octet pour octet et la réouverture. Attendu : `TOUT EST BON`, 0 ECHEC.
4. Contrôle visuel : ouvrir l'app V2 sur le même état et vérifier l'ordre et les cases cochées ; dire à Amelia « copie réelle OK » ou décrire l'écart.

## Plan Change Log

## Review Triage Log

Relecture adverse du diff par l'auteur (aucun sous-agent disponible) : perte de données, purge trop agressive, quota.

| Verdict | Route | Constat et preuve |
|---|---|---|
| high | patch (fait) | Horloge réglée en avance : la purge effacerait un an d'un coup. Garde-fou : purge sautée si l'utilisateur n'a rien fait depuis plus de 31 jours ; les entrées créées automatiquement ne comptent pas comme activité (test `garde-fou`). |
| medium | defer | Garde-fou contourné si l'utilisateur agit pendant la session à l'horloge fausse : la purge suit alors cette date (perte bornée à l'écart d'horloge). Aucun moyen de connaître la vraie date hors réseau ; consigné. |
| medium | defer | La purge est irréversible : `daybyday.state` ne couvre que l'état d'avant la migration, pas le journal V2. Une copie des enregistrements purgés (ou l'export du lot Suivi) la rendrait récupérable ; consigné. |
| medium | accepted | « 2 Mo » : 1,41 Mo en UTF-8 mais 2,82 Mo en UTF-16 (taille mémoire du navigateur). Le quota Chrome est de 5 millions de caractères (10 Mo en UTF-16) : 30 % utilisés, pas de passage à IndexedDB. Question ouverte « Stockage local » de l'archi tranchée par la mesure ; à confirmer par Winston. |
| medium | accepted | Une Task cochée il y a plus d'un an est supprimée avec ses entrées restantes de moins d'un an, si elle en a (cas impossible par l'interface, car elle sort du Backlog) ; sauf si elle a une ligne vivante aujourd'hui, où rien n'est supprimé. |
| low | accepted | Deux onglets : un onglet resté ouvert avec un état périmé peut réécrire des entrées déjà purgées ; elles sont repurgées à l'ouverture suivante, sans effet visible. |
| low | accepted | Écriture refusée (quota) après purge : la purge reste en mémoire, `daybyday.v2` intact sur disque, nouvelle tentative à l'action suivante. |
| false | rejected | « La purge change le Backlog » : 200 scénarios de 400 jours, la purge agissant dans chacun dès le jour 366, et test unitaire contre la règle AD-3 : aucun écart. |
| false | rejected | « La purge réécrit `daybyday.v2` à chaque ouverture » : 20 relances, texte identique ; écriture seulement si `changed`. |
| false | rejected | « La purge supprime des habitudes » : seules les Tasks cochées sont supprimées de force ; test Habit cochée il y a 400 jours conservée. |

## Design Notes

**Règles de la purge.** `cutoff = aujourd'hui − 365 jours`. Entrée supprimée si `date < cutoff`, ou si son marqueur `deletedAt` date (à Paris) d'avant `cutoff`, ou si son élément est purgé. Élément supprimé si son marqueur est antérieur à `cutoff`. Task vivante dont la purge retire la dernière entrée cochée non supprimée antérieure à aujourd'hui : supprimée avec ses entrées (le Backlog ne change pas) ; si une autre entrée cochée de moins d'un an la cache encore, elle reste ; si elle a une ligne vivante aujourd'hui ou plus tard, elle et ses entrées cochées anciennes restent. Habits vivantes, entrées d'aujourd'hui et futures : jamais touchées.

**Décisions sans interlocuteur.** (1) « plus d'un an » = plus de 365 jours (J−365 gardé). (2) Le marqueur d'un élément ou d'une entrée se date en jour de Paris. (3) La purge tourne à l'ouverture et au changement de jour d'une app laissée ouverte (pas à chaque action). (4) Garde-fou d'horloge : voir triage. (5) Volume : mesure en UTF-8 pour la limite de 2 Mo, et borne à 2,5 millions de caractères (la moitié du quota) ; l'UTF-16 est consigné. (6) La fixture réaliste est inventée de bout en bout ; la copie réelle reste au créateur.

## Verification

**Commands:**
- `cd daybyday-web && npx ng build` -- expected: build de production sans erreur
- `cd daybyday-web && npx ng test --watch=false --browsers=ChromeHeadlessNoSandbox` -- expected: tous verts
- `cd daybyday-web && npm run test:contrast` -- expected: ALL PASS
- `cd daybyday-web && NODE_PATH=/opt/node22/lib/node_modules node e2e/{layout,theme,encouragement,celebration,migration,day-change}.e2e.mjs` -- expected: 0 ECHEC
- `cd daybyday-web && NODE_PATH=/opt/node22/lib/node_modules node e2e/v1-copy-check.mjs <copie hors dépôt>` -- expected: TOUT EST BON (créateur)

## Résultats (2026-12-11)

build de production OK ; `ng test` 164 sur 164 (44 nouveaux : purge 14, parité 22 dont 200 scénarios x 400 jours en 20 lots d'environ 5 s, volume 2, fixture réaliste 6) ; `test:contrast` ALL PASS ; e2e layout 207, theme 16, encouragement 60, celebration 83, migration 33, day-change 28 contrôles, 0 échec. Volume : 7 300 entrées et 200 éléments = 1,48 million de caractères, 1,41 Mo en UTF-8, 2,82 Mo en UTF-16 ; ouverture du store sur ce journal 13 à 20 ms ; une action avec écriture complète 9 à 11 ms ; aucune erreur de quota. Pic de mémoire de Chrome pendant la parité : environ 4 Go.
