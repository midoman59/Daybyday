---
title: 'Chaque jour démarre tout seul, sans changement de jour exécuté'
type: feature
ticket: 'story-chaque-jour-demarre-tout-seul-sans-changement-de-jour-execut'
created: '2026-12-10'
status: built
baseline_revision: '4a8e9204dbb62f6b5fddd8bc549dd316884135fe'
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
  - daybyday-web/src/app/core/services/day-by-day-store.service.ts
  - daybyday-web/src/app/features/today/today.component.ts
---

<frozen-after-approval reason="human-owned intent — do not modify unless human renegotiates">

## Intent

**Traces:** E03-REQ-26, E03-REQ-27, E03-REQ-28, E03-REQ-29, E03-REQ-30, E03-REQ-31, E03-REQ-32, E03-REQ-33, E03-REQ-34, E03-REQ-35, E03-REQ-36, E03-REQ-37 ; INV-1, INV-2, INV-3

**Problem:** Depuis la 3.1, aucune habitude n'est créée pour un nouveau jour, le Backlog est « tous les éléments non supprimés » et la date ne change qu'à l'action suivante : un jour qui commence est vide et une app laissée ouverte montre la veille (INV-1).

**Approach:** Le store crée, de façon idempotente et déterministe, les entrées des habitudes du jour (jamais pour un jour passé, jamais sur une clé déjà présente, marqueur de retrait compris) ; le Backlog est calculé depuis le journal ; la date de Paris est rafraîchie au retour au premier plan et à minuit de Paris. Rien n'est supprimé ni modifié au changement de jour.

## Boundaries & Constraints

**Always:** INV-1 (Today = date de Paris courante) ; INV-2 (habitudes du jour d'abord dans l'ordre du Backlog, puis ajouts) ; INV-3 (sans réseau). Aucun texte, style ni écran ne change (bulle, bandeau, confettis, tuiles) ; `daybyday.state` jamais écrit.

**Never:** purge, parité longue, volume (story 3.3) ; synchronisation ; règles de la tuile « Et celle-là ? » (lot 5) ; créer une entrée pour une date passée ; modifier ou supprimer un élément ou une entrée existants au changement de date ; réintroduire `rolloverIfNeeded`.

## I/O & Edge-Case Matrix

| ID | Scenario | Input / State | Expected Output / Behavior | Error Handling |
|----|----------|--------------|---------------------------|----------------|
| E03-REQ-26, 27 | Habitudes du jour | Habitudes lun+jeu et mar ; ouverture un lundi | Entrée du lundi pour la première seulement, `done` faux, `added` faux | — |
| E03-REQ-26 | Exclues | Habitude supprimée ; habitude d'un autre jour ; Task | Aucune entrée | — |
| E03-REQ-28 | Idempotence | 100 relances le même jour, coche entre deux | Une entrée par habitude, case cochée conservée, texte V2 identique | — |
| E03-REQ-29 | Contenu déterministe | Deux magasins vides, puis coche sur l'un, « dernier écrit gagne » | Entrées identiques à la création ; la coche l'emporte | — |
| E03-REQ-30 | Retrait respecté | Entrée du jour retirée, puis relance ou aller-retour de date | Aucune entrée recréée | — |
| E03-REQ-31 | Jour sauté | Dernière ouverture il y a 5 jours | Entrées du seul jour courant ; aucune pour les jours intermédiaires | — |
| E03-REQ-31 | Horloge qui recule | Entrée datée d'un jour futur existe | Aucune création ; rien de supprimé ; Today suit la date de Paris | — |
| E03-REQ-32 | Changement de date | Tasks cochées et non cochées | Éléments et entrées existants inchangés (avant/après) | — |
| E03-REQ-33 | Date à l'écran | App ouverte, minuit de Paris (y compris changement d'heure), ou retour au premier plan | Today, Backlog et `dateLabel` montrent la nouvelle date, aucune ligne de la veille, bandeau de la veille retiré | Minuteur en retard : rattrapé au retour au premier plan |
| E03-REQ-34, 35 | Backlog | Task cochée hier ; Habit cochée des jours passés | Task absente ; Habit présente | — |
| E03-REQ-36 | Task du jour | Task cochée aujourd'hui | Présente aujourd'hui, absente demain | — |
| E03-REQ-37 | Task non cochée | Ajoutée à Today hier, non cochée | Dans le Backlog, absente de Today | — |

</frozen-after-approval>

## Code Map

- `daybyday-web/src/app/core/services/day-by-day-store.service.ts` -- `todayKeySignal` fixé seulement à l'action (`beginAction`) ; `backlog` = éléments non supprimés ; `load()`/`persist()`/`syncFromStorage()` à réutiliser. Ajouter : `todayKey` public, `refreshDay()`, `ensureHabitEntries()`, `backlog` dérivé, `watchDayChange()` (visibilitychange, pageshow, minuteur). `rolloverIfNeeded` n'existe déjà plus (supprimé en 3.1) : rien à retirer, seules des mentions de docs.
- `core/services/paris-date.ts` -- ajouter `nextDateKey`. `startOfParisDay` sert à `updatedAt` des créations (REQ-29).
- `core/services/journal-storage.ts` -- `parseJournal` déduplique par clé : ne pas toucher.
- `features/today/today.component.ts` -- `dateLabel` en `computed` sur `store.todayKey` (même format), bulle remise à zéro au changement de date.
- `app.component.ts` -- démarre `watchDayChange()` une fois (Today et Backlog en profitent).
- Ne pas toucher : styles, gabarits, bulle/bandeau/confettis, `daybyday.state`.

## Tasks & Acceptance

**Execution:**
- [ ] `core/services/paris-date.ts` -- `nextDateKey` -- REQ-33
- [ ] `day-by-day-store.service.ts` -- création idempotente des habitudes, Backlog dérivé, `refreshDay`, `watchDayChange` -- REQ-26 à 37
- [ ] `today.component.ts`, `app.component.ts` -- date à l'écran, démarrage de la surveillance -- REQ-33
- [ ] specs unitaires (store, paris-date, today) ; `e2e/day-change.e2e.mjs` (horloge simulée Playwright) ; seeds des e2e existants inchangés si possible
- [ ] relecture adverse (perte de données, doublons, deux onglets)

**Acceptance Criteria:**
- REQ-28: WHEN l'app est relancée 100 fois le même jour, le texte de `daybyday.v2` shall rester identique octet pour octet après la première.
- REQ-33: WHEN l'horloge passe minuit de Paris sans action, Today shall afficher les entrées du nouveau jour en moins d'une seconde, sans bandeau de la veille.
- REQ-34 à 37 / V1 : un scénario cocher lundi puis ouvrir mardi shall donner les mêmes Today et Backlog que la V1.

## Implementation Notes

- Fichiers : `core/services/day-by-day-store.service.ts` (`todayKey`, `liveItems`, `backlog` dérivé, `refreshDay`, `watchDayChange`, `ensureHabitEntries`), `paris-date.ts` (`nextDateKey`), `today.component.{ts,html}` (`dateLabel` calculé, bulle et confettis arrêtés au changement de date), `app.component.ts` (démarre la surveillance), specs `day-start.spec.ts` (29) et `today-day-change.spec.ts` (1), `e2e/day-change.e2e.mjs`.
- `rolloverIfNeeded` avait déjà disparu avec la réécriture de 3.1 : il ne reste que des mentions dans les documents.
- Le minuteur de minuit tourne hors de la zone Angular : un minuteur de plusieurs heures empêcherait l'app d'être « stable » et retarderait l'enregistrement du service worker (`registerWhenStable:30000`).
- Surprise : `dateLabel` capitalisé par le style (« Mardi 8 décembre ») : les tests comparent sans tenir compte de la casse.
- Note déposée sur la story 3.3 (purge : supprimer la Task avec son entrée cochée sinon elle réapparaît dans le Backlog).

## Plan Change Log

## Review Triage Log

Relecture adverse du diff par l'auteur (aucun sous-agent disponible) : perte de données, doublons, deux onglets.

| Verdict | Route | Constat et preuve |
|---|---|---|
| medium | defer | Une entrée d'un jour futur (horloge en avance puis corrigée) bloque la création des habitudes jusqu'à ce que la date la rattrape ; rien n'est perdu. Consigné dans deferred-work. |
| low | defer | Deux onglets : dernier écrit gagne dans la fenêtre relecture/écriture ; la création du jour est déterministe donc sans effet (test deux onglets e2e : 2 entrées, pas de doublon). |
| false | rejected | « Le changement de date supprime ou modifie des données » : test avant/après (items et entrées existants égaux) ; aucun code de suppression dans `refreshDay`. |
| false | rejected | « Doublon d'entrée au changement de date » : la clé (date, itemId) est testée avec marqueurs de suppression compris ; 100 relances, texte V2 identique. |
| false | rejected | « Le minuteur manque minuit après une veille » : borné à 12 h, rattrapé par visibilitychange et pageshow ; test jour sauté. |
| low | accepted | La modification d'un jour d'habitude (`updateHabit`) crée une entrée `added` vrai (comportement 3.1 conservé). |
| low | accepted | `migration.e2e` a changé d'attente (jour passé : habitudes du jour et Task cochée sortie du Backlog) : voulu par REQ-26 et 34. |

## Résultats (2026-12-10)

build de production OK ; `ng test` 120 sur 120 (30 nouveaux : `day-start.spec.ts` 29, `today-day-change.spec.ts` 1) ; `test:contrast` ALL PASS ; e2e layout 207, theme 16, encouragement 60, celebration 83, migration 33, day-change 28 contrôles, 0 échec.

## Design Notes

**Création du jour.** `ensureHabitEntries()` : pour chaque habitude vivante prévue ce jour de Paris sans AUCUNE entrée à la clé `(date, itemId)` (marqueur de suppression compris, REQ-30), ajoute `{done:false, added:false, addedAt:0, updatedAt: début du jour de Paris, deviceId:'auto'}`. Le `deviceId` constant `auto` et l'`updatedAt` fixe rendent le contenu identique sur tout appareil (pas de conflit) et toute action de l'utilisateur (updatedAt postérieur) l'emporte. Pas de création si une entrée existe à une date postérieure (horloge qui a reculé : rien n'est créé dans le passé relatif des données, rien n'est supprimé). Elle n'écrit que si elle a créé quelque chose.

**Backlog dérivé.** `liveItems` (non supprimés) ; `backlog` = `liveItems` moins les Tasks ayant une entrée cochée, non supprimée, datée avant `todayKey`. `getItem` et Today lisent `liveItems` : une ligne d'aujourd'hui ne disparaît jamais par le calcul du Backlog.

**Date à l'écran.** `refreshDay()` relit le stockage (autre onglet), recalcule la date de Paris, crée les habitudes, écrit si besoin. `watchDayChange()` l'appelle sur `visibilitychange` (visible), `pageshow` et à un minuteur armé sur le prochain minuit de Paris (`startOfParisDay(nextDateKey)`), ré-armé après chaque tir (au moins 1 s, au plus 12 h pour survivre à une veille). Hypothèses de l'epic appliquées : retour au premier plan + minuit de Paris ; `dateLabel` suit la date de Paris.

**Décisions sans interlocuteur.** (1) `addedAt:0` pour les entrées automatiques (le rang vient de l'ordre du Backlog). (2) Un retrait puis relance ne recrée rien : la clé existe. (3) Habitude dont un jour est ajouté via `updateHabit` : comportement 3.1 conservé (entrée `added` vrai). (4) Horloge qui recule : la date affichée suit l'horloge (INV-1), le Backlog suit la même date, aucune création ni suppression.

## Verification

**Commands:**
- `cd daybyday-web && npx ng build` -- expected: build de production sans erreur
- `cd daybyday-web && npx ng test --watch=false --browsers=ChromeHeadlessNoSandbox` -- expected: tous verts
- `cd daybyday-web && npm run test:contrast` -- expected: succès
- `cd daybyday-web && NODE_PATH=/opt/node22/lib/node_modules node e2e/{layout,theme,encouragement,celebration,migration,day-change}.e2e.mjs` -- expected: 0 ECHEC
