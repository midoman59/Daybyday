---
title: "DayByDay V2 — Architecture Spine"
template: arch-spine
label: "Architecture Spine"
version: 1.0.0
status: final
created: "2026-12-10"
updated: "2026-12-10"
sources:
  - ../brief-daybyday-v2/brief-daybyday-v2.md
  - ../research-sync-et-push-gratuits-daybyday/research-sync-et-push-gratuits-daybyday.md
  - ../../daybyday-web/src/app/core/models/item.model.ts
  - ../../daybyday-web/src/app/core/services/day-by-day-store.service.ts
  - ../design-system/DESIGN.md
  - ../design-system/EXPERIENCE.md
---

# DayByDay V2 — Architecture Spine

## Table of Contents

- [Context and inherited invariants](#context-and-inherited-invariants)
- [Design paradigm and boundaries](#design-paradigm-and-boundaries)
- [Invariants and decisions](#invariants-and-decisions)
- [Consistency conventions](#consistency-conventions)
- [Stack](#stack)
- [Structural seed and operations](#structural-seed-and-operations)
- [Validation plan](#validation-plan)
- [Explicitly deferred decisions](#explicitly-deferred-decisions)
- [Open questions](#open-questions)

## Context and inherited invariants

Application personnelle à un seul utilisateur, sur trois appareils (Android, iPad, PC du travail sans Google). Contraintes du [brief](../brief-daybyday-v2/brief-daybyday-v2.md) : 100 % gratuit sans carte, hors-ligne possible, même liste partout, deux rappels par jour (9 h et 17 h 50) **sur Android seulement**, suivi conservé un an, journée sans élément = « pas faite ». La [recherche](../research-sync-et-push-gratuits-daybyday/research-sync-et-push-gratuits-daybyday.md) recommande Cloudflare ; ses chiffres restent **non vérifiés sur les pages officielles** et sont testés par le plan de validation.

**État du code V1 ratifié.** Modèle `Item` (Task ou Habit, jours 0 = dimanche), `TodayEntry {itemId, done}`, état dans `localStorage` (`daybyday.state`), changement de jour exécuté par le premier appareil ouvert (`rolloverIfNeeded`). Ce dernier point **ne survit pas** à la synchronisation : voir AD-3.

## Design paradigm and boundaries

**Local-d'abord.** L'app lit et écrit toujours en local (signaux Angular) ; un service de synchronisation échange les changements en arrière-plan avec un petit serveur Cloudflare. Le serveur est une boîte aux lettres et un planificateur de rappels, pas la source de vérité de l'interface.

```mermaid
flowchart LR
  UI[Composants Angular] --> Store[Store local à signaux]
  Store --> LS[(localStorage / IndexedDB)]
  Store --> Sync[Service de synchronisation]
  Sync -->|HTTPS + code secret| API[Worker API]
  API --> D1[(D1)]
  Cron[Cron toutes les 10 min] --> Push[Worker rappels]
  Push --> D1
  Push -->|Web Push VAPID| Android[Android]
  SW[Service worker perso] --> Android
```

**Propriété des données.** Le serveur détient une copie par « espace de synchronisation » (identifié par l'empreinte du code secret) ; chaque appareil détient la sienne. Dépendances : l'interface ne parle qu'au store, le store seul au service de synchronisation.

## Invariants and decisions

### AD-1 — Local-d'abord, synchronisation en arrière-plan
- **Binds:** all
- **Prevents:** une interface bloquée ou vide hors-ligne ; une logique qui attend le serveur.
- **Rule:** toute action s'applique d'abord en local ; la synchronisation est asynchrone, rejouable et sans effet visible bloquant.
- **Why:** usage quotidien rapide, utilisable dans le métro. [ADOPTED]

### AD-2 — Synchronisation « dernier écrit gagne » par enregistrement
- **Binds:** all
- **Prevents:** fusions incohérentes entre appareils ; suppressions « ressuscitées ».
- **Rule:** chaque enregistrement (élément, entrée de journal) porte `id`, `updatedAt` (horodatage en ms, UTC), `deviceId` et `deletedAt` optionnel (marqueur de suppression). Le plus récent `updatedAt` gagne ; en cas d'égalité, le plus grand `deviceId` gagne. Les marqueurs de suppression sont purgés après 1 an.
- **Why:** un seul utilisateur, éditions rarement simultanées : un CRDT serait disproportionné. [ADOPTED]

### AD-3 — Journal par jour au lieu d'un Today muté ; plus de « changement de jour » exécuté
- **Binds:** all
- **Prevents:** deux appareils qui se contredisent au changement de jour ; un suivi qui devient faux quand on modifie une habitude.
- **Rule:** une entrée de journal `DayEntry {date, itemId, done, added, updatedAt, deviceId}` est identifiée par `(date, itemId)`. La date est la date civile **Europe/Paris**. À la première ouverture d'un jour, l'app crée de façon **idempotente** les entrées des habitudes prévues ce jour (même clé, même contenu : pas de conflit). Today(D) = entrées de D. Backlog affiché = éléments non supprimés dont aucune entrée antérieure à aujourd'hui n'est cochée pour une Task ; les Habits restent toujours. Retirer de Today = supprimer l'entrée (marqueur). Suivi(D) = entrées cochées / entrées totales de D ; sans entrée = « pas faite ».
- **Why:** règles V1 conservées (Task faite disparaît du Backlog le lendemain, Habit jamais) mais calculées, pas exécutées. [ADOPTED]

### AD-4 — Identification par code de synchronisation secret
- **Binds:** all
- **Prevents:** compte Google ou e-mail obligatoire ; fuite par journalisation.
- **Rule:** au premier lancement, l'app génère un code aléatoire de 128 bits au moins (affiché en base 32, avec QR). Le serveur ne stocke que son empreinte SHA-256 et l'utilise comme identifiant d'espace. L'appareil l'envoie dans un en-tête à chaque appel ; jamais dans l'URL, jamais journalisé. Limitation de débit par espace et par IP. Régénérer = créer un nouvel espace, puis y copier les données, puis supprimer l'ancien.
- **Why:** un mot de passe sans compte : suffisant pour une app personnelle. [ADOPTED]

### AD-5 — Rappels : Android seulement, une seule tâche planifiée toutes les 10 minutes
- **Binds:** all
- **Prevents:** doublons sur trois appareils ; décalage lors du changement d'heure ; rappel envoyé deux fois.
- **Rule:** un seul abonnement push est enregistré (appareil Android choisi dans les réglages). Un Cron Trigger passe toutes les 10 minutes ; le Worker convertit l'heure en Europe/Paris et envoie le rappel si le créneau 9 h 00 ou 17 h 50 est atteint et n'a pas déjà été envoyé ce jour (date du dernier envoi stockée en D1). Le rappel du soir est **toujours** envoyé. Un abonnement refusé avec le statut 410 est supprimé ; l'app re-vérifie et re-souscrit à chaque ouverture.
- **Why:** le fuseau est géré par la date locale, pas par des horaires UTC en dur ; un cron en retard rattrape le créneau. [ADOPTED]

### AD-6 — Service worker personnalisé au-dessus de `ngsw`
- **Binds:** all
- **Prevents:** deux notifications pour un même push ; perte du cache hors-ligne d'Angular.
- **Rule:** un fichier de service worker personnalisé importe `ngsw-worker.js` puis gère uniquement les événements `push` et `notificationclick`. Chaque push affiche une notification (exigence de Safari/Chrome).
- **Why:** risque connu de doublon à confirmer par prototype. [ASSUMPTION: le comportement du doublon n'est pas revérifié pour Angular 19.]

### AD-7 — Front statique inchangé, API sur un domaine Worker avec CORS restreint
- **Binds:** all
- **Prevents:** un deuxième hébergement front ; un accès ouvert à l'API.
- **Rule:** le front reste sur GitHub Pages ; l'API est un Worker sur son domaine gratuit ; CORS n'autorise que l'origine de Pages.

### AD-8 — Migration V1 non destructive
- **Binds:** all
- **Prevents:** perte des données de la V1.
- **Rule:** au premier lancement V2, `daybyday.state` est converti (éléments avec `updatedAt = createdAt`, entrées d'aujourd'hui) et la clé V1 est conservée telle quelle comme sauvegarde, sans être supprimée.

### AD-9 — Messages et tuile « Et celle-là ? » calculés côté client
- **Binds:** all
- **Prevents:** besoin d'un service de contenu ; résultat différent selon l'appareil.
- **Rule:** les messages d'encouragement (une dizaine de variantes) sont tirés au sort localement. La tuile « Et celle-là ? » choisit un élément de façon déterministe à partir de la date et de la liste (même résultat sur tous les appareils synchronisés).

## Consistency conventions

| Concern | Convention |
|---|---|
| Identifiants | UUID v4 générés côté client |
| Dates civiles | `YYYY-MM-DD` en Europe/Paris ; horodatages `updatedAt` en ms UTC |
| Jours de la semaine | 0 = dimanche … 6 = samedi (inchangé depuis la V1) |
| Suppression | Marqueur `deletedAt`, jamais d'effacement immédiat |
| Erreurs d'API | `{ "error": "<code>", "message": "<texte court>" }` ; 401 si code inconnu |
| Journalisation | Jamais le code secret ni les noms d'éléments |
| Langue | Interface et messages en français |

## Stack

| Nom | Version |
|---|---|
| Angular, Angular Material, `@angular/service-worker` | 19.x (existant) |
| Icônes | `lucide-angular` |
| Police | Plus Jakarta Sans (Fontsource, auto-hébergée) |
| Serveur | Cloudflare Workers + D1 + Cron Triggers (offre gratuite) |
| Web Push depuis le Worker | bibliothèque WebCrypto à choisir au prototype (`@pushforge/builder`, `web-push-neo` ou `@block65/webcrypto-web-push`) |

[ASSUMPTION: les versions exactes de Wrangler, de la bibliothèque push et de `lucide-angular` seront figées au prototype ; le réseau de cette session ne permet pas de les vérifier.]

## Structural seed and operations

**Déploiement.** Front : GitHub Pages (inchangé, déploiement sur `main`). API : un Worker (`wrangler`) dans un dossier du dépôt, déployé séparément. La V2 se construit sur la branche `v2`.

**Enveloppe d'exploitation (offre gratuite).** Un cron toutes les 10 minutes fait environ 144 appels par jour, très loin de la limite de 100 000 requêtes. Les synchronisations d'un seul utilisateur restent largement sous les quotas D1. Pas de dépassement payant possible sur l'offre gratuite : au-delà des quotas, les appels échouent et l'app continue en local.

**Sauvegarde.** Chaque appareil garde une copie complète ; la synchronisation sert aussi de sauvegarde. Demander `navigator.storage.persist()` sur iPad. Un export manuel du serveur reste possible.

```mermaid
erDiagram
  SPACE ||--o{ ITEM : contient
  SPACE ||--o{ DAY_ENTRY : journalise
  SPACE ||--o| PUSH_SUBSCRIPTION : abonne
  ITEM ||--o{ DAY_ENTRY : apparait_dans
  SPACE {
    string id_empreinte_du_code
  }
  ITEM {
    string id
    string type
    string name
    int updatedAt
    int deletedAt
  }
  DAY_ENTRY {
    string date
    string itemId
    bool done
    int updatedAt
  }
  PUSH_SUBSCRIPTION {
    string endpoint
    string lastMorningDate
    string lastEveningDate
  }
```

**Structure minimale.** `daybyday-web/` (front existant, nouveau dossier `core/sync`), `worker/` (API de synchronisation, abonnement push, cron, schéma D1).

## Validation plan

Avant de construire, un prototype prouve ou réfute les points non vérifiés :

| # | Test | Passe si |
|---|---|---|
| 1 | Worker d'essai qui signe un push VAPID | CPU sous 10 ms, notification reçue sur l'Android |
| 2 | Inscription Cloudflare | aucune carte bancaire demandée |
| 3 | Cron toutes les 10 min | rappels à 9 h et 17 h 50 (± 10 min) pendant 3 jours |
| 4 | Changement d'heure | simulation de la conversion Paris autour de l'heure d'été et d'hiver |
| 5 | Trois appareils hors-ligne puis reconnectés | convergence sans perte avec éditions conflictuelles |
| 6 | Migration V1 | les données existantes s'affichent après mise à jour |
| 7 | Service worker personnalisé | une seule notification par push, cache `ngsw` intact |
| 8 | Quotas D1 et Workers | relus sur les pages officielles (non vérifiés à ce jour) |

## Explicitly deferred decisions

| Décision | Qui | Déclencheur |
|---|---|---|
| Forme exacte de l'API de synchronisation (requête de changements, pagination) | epic Synchronisation | début de la construction |
| Règle « Garder » de la tuile « Et celle-là ? » (repousser de combien de jours) | epic Backlog | avant la construction de la tuile |
| Choix de la bibliothèque Web Push | prototype | test 1 |
| Politique de purge du serveur (D1) | epic Synchronisation | après 6 mois d'usage |
| Réglage de l'appareil qui reçoit les rappels (si le téléphone change) | epic Rappels | avant la construction |

## Open questions

- **Stockage local :** `localStorage` suffit-il pour un an de journal (environ quelques centaines d'entrées par mois), ou faut-il passer à IndexedDB ? Hypothèse : `localStorage` suffit ; à trancher au prototype. Qui : Winston.
- **Quotas D1 :** les limites citées par la recherche ne sont pas confirmées sur les pages officielles. Qui : test 8 du plan de validation.
