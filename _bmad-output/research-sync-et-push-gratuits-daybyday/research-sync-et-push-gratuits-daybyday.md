---
title: 'Recherche technique : synchronisation et rappels push gratuits pour DayByDay V2'
type: technical
topic: 'Sync multi-appareils + 2 rappels push/jour, 100 % gratuit, sans Google'
decision: 'Choisir la pile gratuite qui synchronise Android, iPad et PC et envoie 2 rappels par jour'
status: final
preset: standard
validation: normal
created: '2026-12-10'
updated: '2026-12-10'
---

# Synchronisation et rappels push gratuits pour DayByDay V2

**Décision servie :** choisir une pile 100 % gratuite pour (1) la même liste sur Android, iPad et PC du travail, (2) deux rappels push par jour (matin, soir), (3) une identification sans Google.

> **Limite de méthode, à lire d'abord.** Les pages officielles de Firebase, Supabase, Cloudflare, GitHub, WebKit et Angular étaient bloquées pour les chercheurs. Presque tous les chiffres viennent de résumés de recherche, sans date de publication. Confiance plafonnée à *moyenne* ; les points marqués **[à vérifier]** doivent être relus sur les pages officielles avant de s'engager. Les digests sources sont dans `digests/`.

## Résumé et recommandation

**Recommandation : Cloudflare Workers (gratuit) avec une base D1, des Cron Triggers pour les deux rappels, et un code de synchronisation secret à la place d'un compte.** L'app reste « locale d'abord » : elle fonctionne hors-ligne et se synchronise quand le réseau est là.

Pourquoi :
- Les quotas gratuits sont très larges pour un seul utilisateur : 100 000 requêtes/jour, 5 Cron Triggers, D1 à 5 M lectures et 100 000 écritures/jour, 5 Go. Deux push et trois appareils n'en consomment qu'une fraction.
- Pas de pause d'inactivité annoncée et pas de carte bancaire annoncée (« no credit card required »), contrairement à Firebase et Supabase.
- Les crons sont conçus pour des heures fixes, ce qui convient aux rappels.

## Matrice de décision

| Critère | Cloudflare | Firebase | Supabase | GitHub Actions seul |
|---|---|---|---|---|
| Gratuit sans carte | Annoncé, **à vérifier** | **Non** : les fonctions planifiées exigent le plan Blaze (carte, pas de plafond de dépense) | Probable, non confirmé | Oui (dépôt public) |
| Heure fixe fiable | Bonne (cron natif) | Bonne, mais payante | Bonne (pg_cron, en UTC) | **Mauvaise** : retards de 5 à 30 min, cas extrêmes de plusieurs heures |
| Risque de coupure | Non rapporté | Facturation imprévue | **Pause du projet après 7 jours de faible activité** | **Cron désactivé après 60 jours sans activité du dépôt** |
| Web Push (VAPID) | Faisable avec une bibliothèque WebCrypto (`web-push` classique incompatible) | FCM gratuit | Aucun exemple vérifié sous Deno | Faisable, mais où stocker les abonnements ? |
| Sync de la liste | D1 ou KV, largement dans le gratuit | Firestore (offline intégré) | Postgres (offline à coder) | Pas adapté |
| Verdict | **Recommandé** | Exclu par « 100 % gratuit » | Possible, plus fragile | Insuffisant seul |

## Constats par thème

**Cloudflare** (confiance moyenne). Workers Free : 100 000 req/jour, 10 ms de CPU par appel, 5 Cron Triggers. D1 : 5 M lectures et 100 000 écritures/jour, 5 Go ; depuis le 2026-09-01 les requêtes échouent au-delà des quotas. KV : 1 000 écritures/jour. Pour le push, les bibliothèques `@pushforge/builder`, `web-push-neo` et `@block65/webcrypto-web-push` fonctionnent avec WebCrypto. **[à vérifier]** que la signature VAPID tient dans 10 ms de CPU, et la confirmation « sans carte » à l'inscription.

**Firebase** (confiance moyenne). Cloud Functions exige Blaze (carte). Cloud Scheduler : 3 jobs gratuits, puis 0,10 $/mois chacun. Les alertes de budget ne bloquent pas la dépense. Firestore Spark : 1 Gio, 50 000 lectures et 20 000 écritures/jour. Un compte anonyme perdu (cache effacé sur l'iPad) laisse des données orphelines.

**Supabase** (confiance moyenne). Free : 0,5 Go, 500 000 invocations. **Pause après 7 jours de faible activité**, avec des témoignages de pauses sans e-mail. Le guide officiel de push ne couvre pas Web Push VAPID.

**GitHub Actions** (confiance moyenne). Gratuit pour un dépôt public. Cron retardé en début d'heure, parfois très en retard, désactivé après 60 jours d'inactivité (contournable). Utile seulement comme filet de secours, par exemple pour garder le dépôt actif.

**Web Push sur vos appareils.**
- **iPad (Apple, confiance haute)** : push disponible dans une PWA ajoutée à l'écran d'accueil, iOS/iPadOS 16.4 ou plus. Permission demandée sur un tap. Chaque push doit afficher une notification, sinon Safari retire la permission.
- **iPad, fiabilité (forums, confiance faible)** : abonnements parfois perdus sans signal, bug WebKit 273063 ouvert. Mitigation : re-vérifier et re-souscrire à chaque ouverture de l'app.
- **Android Chrome (confiance faible à moyenne)** : le mode économie d'énergie peut retarder ; l'urgence « high » aide. Sans impact à 2 notifications par jour.
- **Angular** : `SwPush` suffit pour s'abonner. Un handler push personnalisé risque d'afficher des doublons avec `ngsw` ; la solution documentée est un service worker personnalisé qui importe `ngsw-worker.js`. **[à vérifier]** le statut actuel de ce bug.
- **Stockage iPad** : Safari peut effacer les données d'un site peu utilisé ; les PWA installées ont leur propre compteur mais des pertes sont rapportées. Demander `navigator.storage.persist()`, et la synchronisation sert aussi de sauvegarde.

**Identification sans Google (non couverte par la recherche, proposition de conception).** Un **code de synchronisation secret** : au premier lancement, l'app génère un code long et aléatoire ; le serveur ne garde que son empreinte. Sur un autre appareil, vous saisissez le code (ou scannez un QR). Pas de compte, pas d'e-mail, rien à retenir en dehors de ce code. Risque : quiconque a le code accède aux données, donc il faut le traiter comme un mot de passe.

**Synchronisation des données.** « Dernier écrit gagne » par élément, avec horodatage et marqueur de suppression (*tombstone*), suffit pour une petite liste d'un seul utilisateur. Pas besoin de CRDT.

## Risques

1. Le rappel sur iPad n'est pas garanti à 100 % (limite d'iOS, pas de la pile choisie).
2. Un quota gratuit peut changer : D1 applique déjà des échecs stricts depuis septembre 2026.
3. La « gratuité sans carte » de Cloudflare n'est pas confirmée à l'inscription.
4. Le code de synchronisation perdu ou fuité : prévoir une régénération.
5. L'app passe de 100 % locale à dépendante d'un serveur pour la sync et les rappels (elle reste utilisable hors-ligne).

## À valider par Winston avant de décider

- Relire les pages officielles de limites Cloudflare (CPU des crons, inscription sans carte).
- Prototype : un Worker avec `@pushforge/builder` envoyant un push à un Android et à l'iPad, sur quelques jours.
- Choix entre un service worker personnalisé et `ngsw` pour éviter les doublons.
- Schéma de sync (éléments, résumés journaliers pour le suivi, marqueurs de suppression) et conservation de l'historique du suivi.
- Plan B si Cloudflare pose un problème de carte : Supabase avec keep-alive, ou hybride cron Cloudflare + GitHub.

## Sources

Voir les digests : `digests/cloudflare-ghactions-r1-1.md`, `digests/firebase-supabase-r1-1.md`, `digests/webpush-angular-r1-1.md` (liens, éditeurs et dates d'accès le 2026-12-10).
