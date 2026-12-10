---
title: "DayByDay V2 — Brief produit"
template: brief
label: "Product Brief"
version: 1.4.0
status: final
created: "2026-12-10"
updated: "2026-12-10"
sources:
  - ../design-system/DESIGN.md
  - ../design-system/EXPERIENCE.md
  - ../research-sync-et-push-gratuits-daybyday/research-sync-et-push-gratuits-daybyday.md
---

# DayByDay V2 — Brief produit

## Executive summary

DayByDay est une application personnelle de tâches à deux espaces : un **Backlog** où l'on vide sa tête, et un **Today** où l'on ne voit que la journée. La V1 liste bien, mais elle n'aide ni à rester concentré sur aujourd'hui ni à se sentir avancer, et elle ne rappelle rien : le créateur remplit sa journée le matin, puis oublie de cocher.

La V2 change de promesse : **rester focus sur la journée et être encouragé à chaque avancement.** Today ne montre rien d'hier ni de demain. Chaque case cochée déclenche un petit message joyeux, et une belle animation célèbre la journée terminée. Deux rappels par jour (9 h et 17 h 50) comblent l'oubli. Une tuile « Et celle-là ? » ravive les vieilles idées du Backlog. Un écran de suivi séparé, en cases d'intensité d'indigo, donne la vue semaine ou mois sans polluer Today. La même liste suit l'utilisateur sur Android, iPad et PC du travail, sans compte Google et sans frais.

## Problem

Le créateur est l'unique utilisateur. Il utilise peu la V1 aujourd'hui, avec peu de recul (hypothèses, pas des mesures d'usage). Il a nommé quatre frictions :

- **Pas de focus sur la journée.** Voir plusieurs jours à la fois le perturbe ; il veut seulement ce qui compte aujourd'hui.
- **Pas d'encouragement.** La V1 n'a aucun retour quand une tâche avance.
- **L'oubli de cocher.** Il remplit sa journée le matin, puis oublie de cocher ensuite, faute de rappel.
- **Un Backlog qui devient un cimetière.** Rien ne l'oblige à décider quoi faire d'une vieille idée.

Aujourd'hui, ses données restent dans chaque navigateur : la liste de son Android n'est pas celle de son iPad ni de son PC de travail.

## Solution

Une PWA (installée sur l'écran d'accueil) qui garde les deux espaces de la V1 et ajoute six choses.

1. **Today focalisé.** Uniquement les habitudes du jour et les éléments choisis, rien d'autre. Le Backlog reste la réserve de tout ce qui viendra plus tard, avec deux types : tâche ponctuelle et routine.
2. **Encouragement présent.** Un petit message franchement joyeux à chaque case cochée ; une belle animation quand toutes les cases du jour sont cochées. Pas de séries ni de scores qui culpabilisent.
3. **Deux rappels par jour.** À **9 h**, un message motivant pour saisir sa journée ; à **17 h 50**, une question : « tout est saisi et coché ? ».
4. **Tuile « Et celle-là ? ».** Chaque jour, une seule vieille idée du Backlog est proposée avec trois choix : *Aujourd'hui*, *Garder*, *Jeter*. Elle remet de la décision dans le Backlog sans corvée de tri, et sans classer ses éléments.
5. **Écran Suivi.** Séparé de Today, avec une bascule Semaine / Mois : une case par jour, indigo plein (journée complète), indigo moyen (en partie), case vide à contour (rien). Pas de rouge.
6. **Même liste sur tous les appareils.** Synchronisation entre Android, iPad et PC, sans compte Google, grâce à un code de synchronisation secret. L'app reste utilisable hors-ligne.

Charte : Bento Grid + Minimalisme, indigo nuit, mode sombre qui suit le téléphone, icônes Lucide, Angular Material conservé (voir [`DESIGN.md`](../design-system/DESIGN.md) et [`EXPERIENCE.md`](../design-system/EXPERIENCE.md)).

## What makes it different

Face aux apps de tâches classiques (priorités, tags, projets) et aux apps d'habitudes (séries, scores), DayByDay choisit un angle étroit : **la journée présente seulement, avec de la joie et sans pression.** Les alternatives réalistes sont un carnet papier, les notes du téléphone ou une app de tâches du commerce. Aucune ne combine Today sans passé ni futur, des encouragements immédiats et un suivi doux. L'avantage est celui du focus et de la fabrication sur mesure, pas une fonction rare. [ASSUMPTION: pas de comparaison d'apps concurrentes menée ; l'avis ci-dessus vient de la connaissance générale du créateur et de Mary.]

## Who it serves

**Une seule personne : le créateur.** Il passe d'un téléphone Android à un iPad et à un PC de travail où la connexion Google est indisponible. Il veut ouvrir l'app, voir ce qui compte aujourd'hui, cocher en se sentant encouragé, et ne rien oublier. Une journée réussie : il remplit le matin, coche au fil de la journée, est relancé le soir, et la journée se termine par une petite fête.

## Success criteria

Bar d'une app personnelle, à vérifier par l'usage du créateur. [ASSUMPTION: seuils proposés par Mary, à confirmer avec lui.]

- **Utilisation** : l'app est ouverte au moins une fois par jour pendant 3 semaines consécutives.
- **Cocher** : au moins 80 % des jours, la journée est remplie le matin et les cases sont cochées avant le rappel du soir.
- **Rappels** : les deux notifications arrivent à l'heure choisie (± 10 min) sur Android, et au moins 5 jours sur 7 sur iPad.
- **Synchronisation** : une case cochée sur un appareil apparaît sur les deux autres en moins de 10 secondes avec réseau, et sans perte après un retour hors-ligne.
- **Backlog** : après 4 semaines, le créateur ne le qualifie plus de « cimetière » (jugement personnel).
- **Coût** : 0 € par mois, sans carte bancaire.

## Scope

**Dans la V2 :**
- Today focalisé, Backlog (tâche ponctuelle et routine), cocher et retirer.
- Messages d'encouragement et animation de fin de journée.
- Écran Suivi (semaine, mois) alimenté par un résumé quotidien « n faits sur total ».
- Rappels à 9 h et 17 h 50.
- Tuile « Et celle-là ? » dans Today.
- Synchronisation Android, iPad et PC par code secret ; fonctionnement hors-ligne.
- Nouvelle charte déjà définie (voir ci-dessus).

**Hors V2 :** priorités, tags, projets, séries ou scores, partage avec d'autres personnes, comptes avec mot de passe, historique détaillé des tâches, vue calendrier de plusieurs jours sur Today.

## Vision

Si ça marche, DayByDay reste un petit carnet joyeux : un coin « Un jour » pour archiver les vieilles idées, des messages qui évoluent avec le moment de la journée, peut-être une version partageable avec un proche. Toujours sans pression ni passé qui pèse.

## Decisions confirmed

- **Backlog** : la tuile « Et celle-là ? » est retenue.
- **Rappels** : 9 h le matin, 17 h 50 le soir.
- **Messages d'encouragement** : une dizaine de variantes courtes, tirées au sort, validées par le créateur ; les textes seront écrits avec Sally.

## Open questions

| # | Question | Proposition de Mary | À décider par |
|---|---|---|---|
| 1 | Suivi : comment compter une journée avec uniquement des routines, ou sans aucun élément ? | Journée vide = case neutre, pas « ratée » [ASSUMPTION] | Créateur |
| 2 | Durée de conservation du résumé quotidien | Illimitée (quelques octets par jour) [ASSUMPTION] | Créateur |
| 3 | Pile technique : Cloudflare Workers + D1 + cron, synchronisation « dernier écrit gagne » | Faire valider par Winston ; les chiffres de la recherche ne sont pas vérifiés sur les pages officielles ; rappel iPad non garanti à 100 % | Winston |
| 4 | Mise à jour de la charte pour Suivi, rappels, code de synchronisation, tuile « Et celle-là ? » | Passer par Sally | Sally |

**Prochaines étapes suggérées :** Winston (architecture sync et push) → Sally (mise à jour de la charte) → Sofia (découpage en tickets) → implémentation.
