---
title: 'Une phrase joyeuse à chaque case cochée'
type: feature
ticket: 'story-une-phrase-joyeuse-a-chaque-case-cochee'
created: '2026-12-10'
status: built
baseline_revision: '85c2d8ecb87824e4451ed664ea411500059c4d74'
route: full
route_source: auto
risk: low
review: quick
review_source: auto
lenses_ran: [self-review]
review_loop_iteration: 0
context:
  - _bmad-output/design-system/DESIGN.md
  - _bmad-output/design-system/EXPERIENCE.md
  - daybyday-web/src/app/features/today/today.component.ts
  - daybyday-web/src/app/features/today/today.component.html
  - _bmad-output/arch-daybyday-v2/arch-daybyday-v2.md
---

<frozen-after-approval reason="human-owned intent — do not modify unless human renegotiates">

## Intent

**Traces:** E02-REQ-01, E02-REQ-02, E02-REQ-03, E02-REQ-04, E02-REQ-05, E02-REQ-06, E02-REQ-07, E02-REQ-08, E02-REQ-09 · INV-3, INV-4, INV-6 · OKR-1, OKR-2

**Problem:** Cocher une case sur Today ne donne aucun retour chaleureux ; l'encouragement qui soutient l'ouverture quotidienne (OKR-1) et les journées cochées (OKR-2) manque.

**Approach:** Une bulle flottante (pilule `ink` sur `background`, au-dessus de la navigation) affiche 1,8 s l'une des dix phrases validées, tirée localement sans répéter la précédente, dans une région `aria-live="polite"`. Succès : cocher affiche une phrase 1,8 s, décocher rien, jamais deux fois la même d'affilée, hors-ligne.

## Boundaries & Constraints

**Always:** INV-3 tirage local, aucune requête réseau ; INV-4 contraste AA du texte de la bulle, aucune cible tactile ajoutée (la bulle ignore le toucher) ; INV-6 aucune série, score, rouge, ni mot sur le passé ; modèle de données et clés de stockage inchangés ; ordre des éléments, anneau n/total et état coché inchangés ; mouvement réduit : bulle 1,8 s sans animation.

**Never:** bandeau « Journée terminée », confettis, état « Tout est fait » (story 2.2) ; retour haptique ; persistance de la dernière phrase entre deux ouvertures ; déplacement du focus.

## I/O & Edge-Case Matrix

| ID | Scenario | Input / State | Expected Output / Behavior | Error Handling |
|----|----------|--------------|---------------------------|----------------|
| E02-REQ-01 | Coche | Today à 3 cases, cocher une | Bulle visible avec une des 10 phrases | No error expected |
| E02-REQ-02 | Décoche | Cocher puis décocher | Aucune nouvelle bulle à la décoche | No error expected |
| E02-REQ-03 | Dix variantes | 200 tirages, aléa simulé | Chaque texte ∈ 10 phrases ; les dix sortent | No error expected |
| E02-REQ-04 | Sans répétition | 200 tirages consécutifs, y compris aléa aux bornes (0, 0,999…) | Jamais deux identiques d'affilée | No error expected |
| E02-REQ-05 | Durée | Coche puis +1,8 s | Bulle retirée | No error expected |
| E02-REQ-06 | Coches rapprochées | Deux coches à 1 s | Une seule bulle, nouvelle phrase, retirée 1,8 s après la seconde | Minuteur précédent annulé |
| E02-REQ-07 | Annonce | Inspection | Région `aria-live="polite"`, focus inchangé | No error expected |
| E02-REQ-08 | Hors-ligne | Réseau coupé, cocher | Bulle affichée, zéro requête | No error expected |
| E02-REQ-09 | Mouvement réduit | `reduce`, cocher | Bulle 1,8 s, aucune transition ni animation | No error expected |
| INV-4 | Contraste | Clair et sombre | `background` sur `ink` ≥ 4,5:1 | No error expected |
| INV-6 | Mots interdits | Lecture des 10 phrases | Aucun « hier », « série », « retard », ni score | No error expected |

</frozen-after-approval>

## Code Map

- `daybyday-web/src/app/features/today/today.component.ts` -- `toggleDone(itemId)` : point d'entrée de la coche ; `rows()` donne l'état `done` avant bascule.
- `daybyday-web/src/app/features/today/today.component.html` -- ajouter la région live à la fin de `<main>` ; ne touche ni l'ordre ni l'anneau.
- `daybyday-web/src/app/features/today/today.component.scss` -- style de la bulle ; modèle de placement : `shared/floating-nav/floating-nav.component.scss` (fixed, bas 16 px + safe-area, nav ≈ 62 px de haut).
- `daybyday-web/scripts/contrast.mjs` -- liste PAIRS ; ajouter le couple de la bulle.
- `daybyday-web/e2e/layout.e2e.mjs`, `theme.e2e.mjs` -- à garder verts, modèle pour le nouvel e2e (serveur statique sur `dist/`, seed localStorage `daybyday.state`).
- `daybyday-web/src/app/core/services/day-by-day-store.service.ts` -- `toggleDone` : NE PAS modifier.

## Tasks & Acceptance

**Execution:**
- [x] `daybyday-web/src/app/features/today/encouragement.ts` -- constante des 10 phrases + `pickEncouragement(previous, random)` pur -- REQ-03/04/08
- [x] `daybyday-web/src/app/features/today/today.component.ts` -- signal `bubble`, minuteur 1800 ms (annulé au remplacement et à la destruction), déclenché seulement quand la case passe à cochée -- REQ-01/02/05/06
- [x] `daybyday-web/src/app/features/today/today.component.html` + `.scss` -- région `aria-live="polite"` toujours présente, bulle `ink`/`background`, `pointer-events: none`, fondu 150 ms supprimé en mouvement réduit -- REQ-07/09, INV-4
- [x] `daybyday-web/src/app/features/today/encouragement.spec.ts` et `today.component.spec.ts` -- tirage, bulle, décoche, durée, remplacement, aria-live, mots interdits -- matrice
- [x] `daybyday-web/scripts/contrast.mjs` -- couple `background/ink (bulle)` -- INV-4
- [x] `daybyday-web/e2e/encouragement.e2e.mjs` -- 390 px clair/sombre, hors-ligne, mouvement réduit, parcours V1 -- REQ-08/09

**Acceptance Criteria:**
- E02-REQ-01..09 et INV-3/4/6 comme dans la matrice ; build prod, `ng test`, `test:contrast`, e2e existants et nouveau verts.

## Implementation Notes

Décisions (autonomes, aucun humain présent) :
- Route `full` choisie par taille (>100 lignes avec tests) ; implémentée directement faute de sous-agent de code.
- Tirage : on choisit parmi les 9 autres phrases (`i = floor(r*9)`, `i >= précédente → i+1`), sans boucle de retry ; la « précédente » est la dernière phrase affichée depuis l'ouverture, en mémoire seulement.
- Région `aria-live` toujours dans le DOM (une région insérée avec son texte n'est pas annoncée de façon fiable) ; sans `role` pour rester polie ; `aria-atomic="true"`.
- Bulle sans animation de sortie ; apparition en fondu 150 ms (DESIGN : 150–200 ms ease-out), annulée en mouvement réduit.
- Bulle non interactive (`pointer-events: none`) : n'ajoute aucune cible tactile et ne gêne pas la navigation ; placée à `calc(16px + 62px + 12px + safe-area)` du bas.
- Aucune des assumptions de la story (haptique exclu, 1,8 s en mouvement réduit) n'est confirmée par un humain : appliquées telles quelles.

## Plan Change Log

## Review Triage Log

Passe unique en auto-relecture (aucun sous-agent disponible, personne pour relire en session séparée) : diff relu contre REQ-01..09 et INV-3/4/6, 0 constat. Points vérifiés : minuteur annulé au remplacement et à la destruction ; décoche sans bulle ; tirage borné ; région live toujours montée ; aucun changement de modèle ni de clé de stockage. Une relecture indépendante reste recommandée.

## Design Notes

`pickEncouragement(previous: string | null, random = Math.random): string` — si `previous` est dans la liste, tirage sur les 9 autres (décalage d'index) ; sinon sur les 10. `random()` ∈ [0,1) ; une valeur fautive ≥ 1 est bornée par `Math.min`.

## Verification

**Commands:**
- `cd daybyday-web && npx ng build` -- expected: build prod OK
- `cd daybyday-web && npx ng test --watch=false --browsers=ChromeHeadlessNoSandbox` -- expected: tous verts
- `cd daybyday-web && npm run test:contrast` -- expected: ALL PASS
- `cd daybyday-web && NODE_PATH=/opt/node22/lib/node_modules node e2e/layout.e2e.mjs && ... theme.e2e.mjs && ... encouragement.e2e.mjs` -- expected: 0 ECHEC
