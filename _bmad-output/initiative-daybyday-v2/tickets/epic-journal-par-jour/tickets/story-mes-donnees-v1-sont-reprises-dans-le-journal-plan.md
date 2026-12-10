---
title: 'Mes données V1 sont reprises dans le journal'
type: feature
ticket: 'story-mes-donnees-v1-sont-reprises-dans-le-journal'
created: '2026-12-10'
status: built
baseline_revision: '44fa7c9555d4c20cc65e9fea202e0224607898c4'
route: full
route_source: auto
risk: high
review: quick
review_source: pinned
lenses_ran: [adversarial-self-review]
review_loop_iteration: 0
context:
  - _bmad-output/arch-daybyday-v2/arch-daybyday-v2.md
  - _bmad-output/design-system/EXPERIENCE.md
  - daybyday-web/src/app/core/models/item.model.ts
  - daybyday-web/src/app/core/services/day-by-day-store.service.ts
---

<frozen-after-approval reason="human-owned intent — do not modify unless human renegotiates">

## Intent

**Traces:** E03-REQ-01, E03-REQ-02, E03-REQ-03, E03-REQ-04, E03-REQ-05, E03-REQ-06, E03-REQ-07, E03-REQ-08, E03-REQ-09, E03-REQ-10, E03-REQ-11, E03-REQ-12, E03-REQ-13, E03-REQ-14, E03-REQ-15, E03-REQ-16, E03-REQ-17, E03-REQ-18, E03-REQ-19, E03-REQ-20, E03-REQ-21, E03-REQ-22, E03-REQ-23, E03-REQ-24, E03-REQ-25 ; INV-1, INV-2, INV-3

**Problem:** Le store V1 mute un Today unique et l'écrase au changement de jour ; il ne peut ni dater ses enregistrements ni se synchroniser (AD-2, AD-3). Les données V1 de l'utilisateur sont sa seule copie : elles ne doivent pas être perdues.

**Approach:** Le store lit et écrit un journal (éléments datés + entrées `(date, itemId)`) dans `daybyday.v2`, avec un `deviceId` propre. Au premier lancement, une fonction pure convertit `daybyday.state` sans jamais l'écrire ; Today et Backlog lisent le journal à la date de Paris, avec la même interface publique qu'en V1.

## Boundaries & Constraints

**Always:** INV-1 (Today = entrées non supprimées de la date de Paris) ; INV-2 (Backlog dans l'ordre de création, aucun tri) ; INV-3 (ajout, coche, retrait sans réseau). `daybyday.state` n'est jamais écrit ni supprimé. Aucun texte, style ni écran ne change ; bulle, bandeau et confettis lisent `today()` avec la même forme de lignes.

**Never:** créer les habitudes d'un nouveau jour, calculer le Backlog sur les jours passés, changer la date à l'écran, purger (story 3.2 et 3.3) ; synchronisation ; modifier la tuile « Et celle-là ? » (lot 5) ; supprimer ou réécrire `daybyday.state`.

## I/O & Edge-Case Matrix

| ID | Scenario | Input / State | Expected Output / Behavior | Error Handling |
|----|----------|--------------|---------------------------|----------------|
| E03-REQ-01, 02 | Modèle | Un élément, une entrée | Entrée retrouvée par (date, itemId) avec done, added, addedAt, updatedAt, deviceId ; élément avec updatedAt, deviceId | — |
| E03-REQ-03 | Date de Paris | 2026-03-28T23:30Z puis 2026-03-29T22:30Z, fuseau Pacific/Auckland | 2026-03-29 puis 2026-03-30 ; jour de la semaine cohérent | — |
| E03-REQ-04, 14 | Hors-ligne | `fetch`/XHR espionnés | Aucun appel réseau ; Today = entrées non supprimées du jour | — |
| E03-REQ-05 | deviceId | Premier lancement, puis relancement | Un deviceId créé, identique ensuite, sur chaque écriture | Écriture refusée : id en mémoire, régénéré au lancement suivant |
| E03-REQ-06, 07, 08 | Migration nominale | V1 : 3 éléments, Today 2 entrées dont 1 cochée, `currentDayKey` = jour | 3 éléments, updatedAt = createdAt, même ordre ; 2 entrées, même état et même ordre | — |
| E03-REQ-06 | Champs V1 absents | `today`/`currentDayKey`/`backlog` absents | Défauts V1, aucune erreur | — |
| E03-REQ-09 | Habitude retirée | Habitude prévue le jour V1, absente du Today V1 | Entrée marquée supprimée, absente de Today | — |
| E03-REQ-10 | Sauvegarde | Octets de `daybyday.state` avant/après lancement et actions | Identiques | — |
| E03-REQ-11 | Migration unique | Données V2 présentes, V1 différent | V2 inchangé | — |
| E03-REQ-12 | V1 illisible | `{oups`, `null`, `[]` | Journal vide, V1 intact | Aucune exception |
| E03-REQ-13 | Écriture refusée | `setItem(daybyday.v2)` lève | V1 intact ; app utilisable ; lancement suivant migre | Erreur capturée |
| E03-REQ-15, 16 | Ordre | Habitudes A, B auto ; ajouts X, Y ; coche X, décoche A | A, B, X, Y avant et après | — |
| E03-REQ-17, 18 | Ajout | Z puis Z | Une entrée Z non cochée en fin | — |
| E03-REQ-17 | Retrait puis ajout | Z retiré puis rajouté | Même clé, deletedAt levé, pas de doublon | — |
| E03-REQ-19 | Coche | Cocher, décocher | done s'inverse ; updatedAt croît ; deviceId = appareil | — |
| E03-REQ-20 | Retrait | Retirer une ligne | Entrée supprimée ; élément dans le Backlog | — |
| E03-REQ-21, 22 | Suppression | Élément avec entrées hier et aujourd'hui | Élément et entrée du jour supprimés ; entrée d'hier inchangée | — |
| E03-REQ-23 | Création | Task depuis Today, Habit du jour, Habit d'un autre jour | Task en fin de Backlog et Today ; Habit du jour dans Today ; l'autre au Backlog seul | — |
| E03-REQ-24 | Habitude modifiée | Retirer puis ajouter le jour courant | Entrée supprimée puis recréée | — |
| E03-REQ-25 | Backlog | A, B, C ; filtre, recherche | A, B, C, aucun tri | — |

</frozen-after-approval>

## Code Map

- `daybyday-web/src/app/core/models/item.model.ts` -- `Item` (+ `updatedAt`, `deviceId`, `deletedAt?`), `TodayEntry` (garde `{itemId, done}`), `AppState` (= forme V1, lecture seule pour la migration) ; ajouter `DayEntry`, `JournalData`.
- `daybyday-web/src/app/core/services/day-by-day-store.service.ts` -- réécrit : mêmes méthodes publiques, lit/écrit `daybyday.v2`. Seul consommateur direct des écrans : `today.component.ts` (`today()`, `getItem`, `toggleDone`, `removeFromToday`, `addNewTaskToToday`), `backlog.component.ts`, `today-add.component.ts`, `item-edit.component.ts` -- aucun changement d'API, donc aucun changement d'écran.
- `daybyday-web/src/app/features/today/today.component.ts` -- `dateLabel` : ajouter `timeZone: 'Europe/Paris'` (cohérence INV-1) ; seul changement d'écran.
- Nouveau `core/services/paris-date.ts` (date, jour de semaine, début de jour à Paris), `core/services/v1-migration.ts` (fonction pure), `core/services/journal-storage.ts` (clés, lecture/validation V2), `core/services/clock.ts` (jeton d'horloge injectable).
- `daybyday-web/e2e/*.e2e.mjs` -- les seeds utilisent la date locale : passer à la date de Paris. Nouveau `e2e/migration.e2e.mjs`.
- Ne pas toucher : `daybyday.state`, bulle/bandeau/confettis, styles.

## Tasks & Acceptance

**Execution:**
- [ ] `core/models/item.model.ts` -- étendre le modèle -- E03-REQ-01, 02
- [ ] `core/services/paris-date.ts`, `clock.ts` -- date de Paris, horloge injectable -- E03-REQ-03
- [ ] `core/services/v1-migration.ts` -- `migrateV1(raw, {deviceId, todayKey})` pure et déterministe -- E03-REQ-06 à 12
- [ ] `core/services/journal-storage.ts` -- clés `daybyday.v2`, `daybyday.deviceId`, `parseJournal`, sauvegarde d'un V2 illisible -- E03-REQ-04, 05, 11, 13
- [ ] `core/services/day-by-day-store.service.ts` -- store sur le journal, écritures en un seul `persist`, relecture inter-onglets -- E03-REQ-14 à 25
- [ ] `features/today/today.component.ts` -- `dateLabel` en Europe/Paris
- [ ] specs : `paris-date.spec.ts`, `v1-migration.spec.ts`, `day-by-day-store.service.spec.ts` ; e2e : `migration.e2e.mjs` + seeds des e2e existants à la date de Paris
- [ ] relire le diff de façon adverse (perte de données, concurrence, quota)

**Acceptance Criteria:**
- E03-REQ-10 / INV-3: WHEN l'app se lance, migre puis reçoit des actions, la chaîne brute `daybyday.state` shall rester identique octet pour octet, hors-ligne.
- E03-REQ-11: WHEN `daybyday.v2` existe et est lisible, l'app shall ne pas relire `daybyday.state` ni réécrire V2 au démarrage.
- Parité: Today et Backlog d'un état V1 du jour shall afficher les mêmes éléments dans le même ordre qu'en V1 ; migrer 100 fois le même état shall donner la même sortie.

## Implementation Notes

- Fichiers : `core/models/item.model.ts` (modèle), `core/services/{clock,paris-date,v1-migration,journal-storage}.ts`, `day-by-day-store.service.ts` (réécrit, API publique inchangée), `today.component.ts` (`dateLabel` en Europe/Paris), specs et `e2e/migration.e2e.mjs`.
- `daybyday.state` n'est lu que par `migrateV1` ; aucune écriture ni suppression nulle part (vérifié par test unitaire et e2e, octet pour octet, après actions et hors-ligne).
- E2E existants adaptés : seeds à la date de Paris (à 23 h UTC la date locale et celle de Paris diffèrent) ; `layout.e2e` ne peut plus exiger `daybyday.state` comme seule clé : il vérifie désormais V1 non écrit, `daybyday.v2` et `daybyday.deviceId` présents.
- Surprise : à cheval sur minuit de Paris, un e2e peut voir un Today vide : comportement attendu en 3.1 (le jour est recalculé à chaque action, la création des habitudes du jour est la 3.2).
- Note déposée sur la story 3.2 (voir `tickets.py note`).

## Plan Change Log

## Review Triage Log

Relecture adverse du diff par l'auteur (aucun sous-agent disponible) : perte de données, concurrence, quota.

| Verdict | Route | Constat et preuve |
|---|---|---|
| medium | defer | Un `daybyday.v2` JSON valide mais aux enregistrements malformés est assaini à la lecture puis réécrit : les enregistrements inutilisables sont perdus. Seule une édition manuelle peut les produire ; la copie `daybyday.v2.corrupt` ne couvre que le JSON illisible. À traiter avec la purge (3.3) si besoin. |
| low | defer | Deux onglets : entre la relecture (`beginAction`) et l'écriture, un autre processus peut écrire (fenêtre de quelques microsecondes) : le dernier écrit gagne. Pas de verrou possible avec `localStorage`. |
| medium | defer | Une ancienne version de l'app (service worker en cache sur un autre appareil/onglet) qui écrit encore `daybyday.state` après la migration : ces modifications ne sont plus reprises (REQ-11). Voulu par la story ; à signaler au créateur. |
| medium | accepted | Écriture V2 qui échoue en session : l'état reste en mémoire et chaque action retente ; si l'onglet est fermé avant, les actions de la session sont perdues, la V1 reprise au lancement suivant ne les contient pas. Inévitable sans stockage ; V1 intact (REQ-13). |
| low | accepted | `deviceId` non persisté (clé refusée) : nouvel id au lancement suivant. Sans effet sur l'ordre ni l'affichage. |
| false | rejected | « La migration réécrit V2 à chaque lancement » : test d'idempotence (20 lancements) et e2e (relancement) montrent le même texte octet pour octet ; rien n'est écrit quand V2 est lisible. |
| false | rejected | « Les ajouts du même milliseconde se mélangent » : `addedAt = max(now, dernier+1)`, test avec horloge figée et horloge reculée. |
| false | rejected | « `Today` se trie par `updatedAt` » : tri sur `added` puis `addedAt`/ordre du Backlog uniquement ; test coche/décoche d'une habitude et d'un ajout. |

## Design Notes

**Modèle.** `Item = V1 + {updatedAt:number(ms), deviceId, deletedAt?:number}`. `DayEntry = {date:'YYYY-MM-DD', itemId, done, added, addedAt, updatedAt, deviceId, deletedAt?}`. `daybyday.v2` = `{version:2, items:Item[] (ordre de création, tombstones incluses), entries:DayEntry[]}`. `daybyday.deviceId` = UUID dans sa propre clé. Today(D) = entrées de D non supprimées dont l'élément est vivant ; tri : `added=false` d'abord dans l'ordre du Backlog, puis `added=true` par `addedAt` (jamais `updatedAt`). `addedAt = max(now, max addedAt du jour + 1)` : strictement croissant même sans horloge fine.

**Migration `migrateV1(raw)`.** (1) `raw` absent → `none`. (2) JSON invalide ou racine non objet → `unreadable`. (3) Sinon : `backlog` non tableau → `[]` ; éléments sans id texte ou de type inconnu ignorés, ids dupliqués : le premier gagne ; nom non texte → `''` ; `daysOfWeek` filtré aux entiers 0-6 ; `updatedAt = Date.parse(createdAt)` (0 si illisible, `createdAt` conservé tel quel) ; `deviceId` courant. (4) Date des entrées = `currentDayKey` si c'est une date valide, sinon la date de Paris à l'ouverture. (5) Entrées Today V1 : une par élément existant (doublons et orphelins ignorés), `done` strict booléen, `added=true`, `addedAt = début du jour de Paris + rang`, `updatedAt = début du jour de Paris` -- tout est fonction du seul texte V1 + deviceId, donc rejouable à l'identique. (6) Habitude non supprimée prévue le jour de `currentDayKey` sans entrée : entrée `added=false`, `deletedAt = updatedAt = début du jour`. Écriture : au démarrage, si V2 absent, la migration ne réussit que si `setItem` aboutit ; sinon l'app tourne en mémoire, V1 intact, nouvelle tentative au lancement suivant. Juste avant d'écrire, on relit V2 : un autre onglet l'a peut-être créé, on le prend (REQ-11).

**Décisions prises sans interlocuteur (hypothèses de l'epic appliquées telles quelles).** Jour courant = Paris ; `addedAt` ajouté à l'entrée ; tombstones pour habitudes retirées ; entrées migrées datées `currentDayKey` (si ce jour est passé Today est vide jusqu'à la story 3.2) ; migrés `added=true` ; `backlog()` = tous les éléments non supprimés tant que 3.2 n'est pas faite ; `updateHabit` garde la V1 (toute modification un jour prévu qui n'a plus d'entrée vivante la recrée) ; V2 présent mais illisible : copie brute dans `daybyday.v2.corrupt` (si absente) puis traité comme absent, donc migration depuis V1 si lisible (la V1 reste la source de vérité récupérable) ; V1 absent/illisible : aucune écriture de V2 avant la première action ; écriture V2 qui échoue en cours de session : erreur avalée (`console.error`), l'état reste en mémoire et chaque action retente ; données V1 jamais corrigées, seulement lues.

**Revue critique du plan.** Cas limites retenus : V1 vide (`{}`) migre vers un journal vide mais écrit (migration faite) ; V1 corrompu : pas d'exception, V1 intact, pas d'écriture ; Today V1 avec habitude retirée : tombstone, pas de résurrection quand 3.2 créera les habitudes (REQ-30) ; jour passé : entrées à `currentDayKey`, Today de la date de Paris vide, rien de perdu, la story 3.2 le règle ; quota : échec d'écriture capturé, V1 intact, nouvelle tentative ; double migration : V2 existant ignore V1, et la sortie est déterministe donc deux onglets écrivent les mêmes octets ; deux onglets ensuite : chaque action relit V2 si son contenu a changé (événement `storage` + relecture avant écriture) pour ne pas écraser l'autre onglet avec un instantané périmé ; minuit entre deux actions : la date est recalculée à chaque action, la ligne affichée peut alors disparaître (complété par 3.2) ; `crypto.randomUUID` indisponible (contexte non sécurisé) : même limite qu'en V1, repli sur un id aléatoire de secours.

## Verification

**Commands:**
- `cd daybyday-web && npx ng build` -- expected: build de production sans erreur
- `cd daybyday-web && npx ng test --watch=false --browsers=ChromeHeadlessNoSandbox` -- expected: tous verts
- `cd daybyday-web && npm run test:contrast` -- expected: succès
- `cd daybyday-web && NODE_PATH=/opt/node22/lib/node_modules node e2e/{layout,theme,encouragement,celebration,migration}.e2e.mjs` -- expected: 0 ECHEC

**Résultats (2026-12-10) :** build de production OK ; `ng test` 90 sur 90 (dont 41 nouveaux : migration, date de Paris, store) ; `test:contrast` ALL PASS ; e2e layout 207, theme 16, encouragement 60, celebration 83, migration 33 contrôles, 0 échec.
