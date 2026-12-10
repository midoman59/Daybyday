# Digest r1-1 : Firebase vs Supabase (accès 2026-12-10)

AVERTISSEMENT METHODE : firebase.google.com et supabase.com sont INACCESSIBLES en WebFetch (ENOTFOUND, hôtes hors liste réseau de la session). Tous les constats ci-dessous viennent de résumés WebSearch de pages officielles/tierces, pas de lecture directe des pages. Dates de publication non récupérées (pub_date=unknown). Confiance plafonnée en conséquence.

## Firebase
- Cloud Functions for Firebase exige le plan Blaze (facturation liée, carte généralement requise) ; Spark limité aux produits sans coût | https://firebase.google.com/docs/projects/billing/firebase-pricing-plans | Google/Firebase | unknown | accessed=2026-12-10 | high | pricing
- Blaze garde un palier gratuit Functions (invocations, calcul, trafic) ; $300 de crédit possible si éligible ; les alertes de budget NE plafonnent PAS la dépense | https://firebase.google.com/docs/projects/billing/firebase-pricing-plans | Google/Firebase | unknown | accessed=2026-12-10 | med | pricing
- Fonctions planifiées (onSchedule v2) créent un job Cloud Scheduler : 0,10 USD/mois par job, 3 jobs gratuits par compte Google ; Scheduler API à activer ; les versions localisées de la doc indiquent Blaze obligatoire (anglais indirect) | https://firebase.google.com/docs/functions/schedule-functions | Google/Firebase | unknown | accessed=2026-12-10 | med | pricing
- Spark Firestore (édition Standard) : 1 GiB stockage, 10 GiB/mois egress, 50K lectures/jour, 20K écritures/jour, 20K suppressions/jour | https://firebase.google.com/pricing | Google/Firebase | unknown | accessed=2026-12-10 | med | limit
- FCM listé comme produit sans coût (Spark), aucun quota de messages chiffré trouvé | https://firebase.google.com/pricing | Google/Firebase | unknown | accessed=2026-12-10 | med | pricing
- Auth Spark : plafond 3 000 DAU pour la plupart des fournisseurs (une version localisée cite les comptes anonymes sous ce plafond ; ancien : illimité) ; après upgrade Identity Platform, anonymes 0-49 999 MAU gratuits, purge auto des anonymes >30 j possible | https://firebase.google.com/docs/auth | Google/Firebase | unknown | accessed=2026-12-10 | low | limit
- Auth anonyme web : activer le fournisseur Anonymous dans la console, upgrade ultérieur possible par liaison d'identifiants. Risque pratique : un compte anonyme perdu (cache effacé, iPad Safari PWA) = données orphelines | https://firebase.google.com/docs/auth/web/anonymous-auth | Google/Firebase | unknown | accessed=2026-12-10 | med | practice

## Supabase
- Free : DB 0,5 GB par projet actif (projets en pause ne comptent plus), 50 000 MAU, 500 000 invocations Edge Functions, egress 5 GB, stockage fichiers 1 GB ; certains quotas appliqués au niveau organisation (sources divergentes) | https://supabase.com/docs/guides/platform/billing-on-supabase ; https://supabase.com/changelog?types=policy | Supabase (+ Neon comparatif tiers, oct. 2026) | unknown | accessed=2026-12-10 | med | limit
- Pause des projets Free après faible activité sur 7 jours ; jamais pour plans payants ; "quelques requêtes/jour" souvent suffisantes mais non garanti ; seule garantie = plan payant | https://supabase.com/docs/guides/platform/free-project-pausing | Supabase | unknown | accessed=2026-12-10 | high | limit
- Fenêtre de restauration après pause : sources contradictoires (1 an dans la doc, 90 jours cité par un incident de statut mai 2026 qualifié de bug d'affichage) | https://status.supabase.com/incidents/v0qk7t3y3c5j | Supabase status | 2026-05 (d'après résumé) | accessed=2026-12-10 | low | limit
- Mail d'avertissement ~1 semaine avant pause ; plusieurs témoignages disent pause sans mail ; keep-alive tiers (cron/GitHub Actions) existent | https://github.com/travisvn/supabase-pause-prevention | communauté | unknown | accessed=2026-12-10 | med | practice
- Retour praticien : discussion GitHub #39271 "données perdues après restauration" (Supabase affirme aucune perte, cause non tranchée) ; avis Trustpilot janv. 2026 critique les pauses | https://github.com/orgs/supabase/discussions/39271 | GitHub communauté | unknown | accessed=2026-12-10 | low | practice
- Planification : pg_cron + pg_net (net.http_post) appelle une Edge Function ; cron en UTC (conversion heure locale/DST à gérer) ; API pg_net en beta | https://supabase.com/docs/guides/functions/schedule-functions | Supabase | unknown | accessed=2026-12-10 | high | practice
- Pas de carte demandée pour le Free d'après les sources vues, mais NON confirmé explicitement | https://supabase.com/pricing | Supabase | unknown | accessed=2026-12-10 | low | pricing
- Auth anonyme : signInAnonymously(), rôle "authenticated" + claim is_anonymous à tester en RLS ; limite IP 30 req/h ; CAPTCHA recommandé ; conversion en compte permanent via updateUser (email) ou linkIdentity | https://supabase.com/docs/guides/auth/auth-anonymous | Supabase | unknown | accessed=2026-12-10 | high | practice
- Guide officiel push = webhook DB -> Edge Function, exemple Expo/FCM (pas Web Push VAPID) ; aucun exemple vérifié de la lib npm web-push sous Deno/Edge Functions ; VAPID via secrets de fonction | https://supabase.com/docs/guides/functions/examples/push-notifications | Supabase | unknown | accessed=2026-12-10 | med | practice

## Pistes à creuser
- Lire directement (après ouverture réseau de firebase.google.com / supabase.com) les pages pricing et pausing pour confirmer chiffres et dates.
- Firebase : FCM web sur iOS Safari PWA (iOS 16.4+, installation à l'écran d'accueil), fiabilité, token expirés.
- Alternative sans Functions Firebase : GitHub Actions cron / cron externe gratuit appelant l'API FCM HTTP v1 (nécessite compte de service) ; ou Cloudflare Workers Cron + Web Push VAPID.
- Supabase : tester web-push (npm) ou @negrel/webpush / implémentation WebCrypto sous Deno ; garder le projet actif via le pg_cron lui-même (activité DB quotidienne) pour éviter la pause.
- Intégration Angular : @angular/fire vs @supabase/supabase-js, service worker Angular (ngsw) vs SW FCM custom (conflit de service workers).
- Sync : Firestore offline persistence (IndexedDB) vs Supabase sans offline natif (à coder).

## Introuvable
- Texte exact actuel de la page pricing Firebase/Supabase (fetch bloqué), dates de publication.
- Confirmation officielle explicite "pas de carte" pour Supabase Free et pour Firebase Spark Auth anonyme ; Blaze obligatoire pour Scheduler en anglais seulement indirect.
- Quota FCM chiffré ; limite exacte anonymous Auth sur Spark (3 000 DAU) non confirmée.
- Retours praticiens récents (Reddit/HN) sur Web Push iOS via FCM ou Supabase Edge + web-push : non trouvés.
- Magic link Supabase : limites d'envoi email (SMTP par défaut très restreint) non vérifiées.
