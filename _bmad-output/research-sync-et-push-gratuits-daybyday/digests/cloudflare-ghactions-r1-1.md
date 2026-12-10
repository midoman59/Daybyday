# Digest r1-1 : Cloudflare vs GitHub Actions (sync + push gratuits)
NOTE METHODO : WebFetch bloque (developers.cloudflare.com et docs.github.com non resolus dans le reseau de la session). Tous les constats viennent de resumes WebSearch de pages officielles/tierces, PAS de lecture directe. pub_date inconnue partout (unknown). Confiance plafonnee a med.

## Cloudflare
- Workers Free : 100 000 requetes/jour (reset 00:00 UTC), 10 ms CPU/invocation, 50 subrequests/requete, 100 Workers/compte | https://developers.cloudflare.com/workers/platform/limits | Cloudflare | unknown | accessed=2026-12-10 | med | limit
- Cron Triggers : 5 par compte sur Free (250 sur Paid) ; doc Cron Triggers dit "par Worker" -> incoherence signalee (issue cloudflare-docs #29326) | https://developers.cloudflare.com/workers/platform/limits ; https://github.com/cloudflare/cloudflare-docs/issues/29326 | Cloudflare | unknown | accessed=2026-12-10 | med | limit
- CPU Free pour cron : non confirme ; un blog tiers (Activepieces, 2026-11-10) avance plus de CPU pour crons >= horaires, source secondaire | https://www.activepieces.com/blog/cloudflare-workers-automation-free-vs-paid-limits.md | Activepieces | 2026-11-10 | accessed=2026-12-10 | low | limit
- D1 Free : 5 M lignes lues/jour, 100 000 ecrites/jour, 5 GB total ; Paid 5 $/mois | https://developers.cloudflare.com/d1/platform/pricing/ | Cloudflare | unknown | accessed=2026-12-10 | med | pricing
- D1 : depuis 2026-09-01 les requetes Free echouent au-dela des limites quotidiennes (changelog) ; enforcement deja evoque 2025-02-10 | https://developers.cloudflare.com/changelog/post/2026-09-01-d1-free-tier-limit-enforcement/ | Cloudflare | 2026-09-01 (date d'URL) | accessed=2026-12-10 | med | limit
- KV Free : 100 000 lectures/jour, 1 000 ecritures/jour, 1 GB stockage, 1 ecriture/s/meme cle ; echec des operations au-dela, reset 00:00 UTC | https://developers.cloudflare.com/kv/platform/limits | Cloudflare | unknown | accessed=2026-12-10 | med | limit
- Carte bancaire : Workers Free annonce "no credit card required" (page produit) ; pas de page precise du flux d'inscription trouvee ; offre Students exige un moyen de paiement | https://www.cloudflare.com/product/workers | Cloudflare | unknown | accessed=2026-12-10 | low | pricing
- Web Push VAPID depuis Worker : web-push (Node) incompatible Workers ; alternatives WebCrypto : @pushforge/builder (zero dep, Workers supporte), web-push-neo (1 dep jose), @block65/webcrypto-web-push, web-push-browser (peu utilise, 33 dl/sem) | https://github.com/draphy/pushforge ; https://github.com/ryoppippi/web-push-neo ; https://www.npmjs.com/package/@block65/webcrypto-web-push | GitHub/npm | unknown | accessed=2026-12-10 | med | practice
- Faisabilite : 2 push/jour = 2 cron + quelques sous-requetes, bien sous 100k req/jour, 5 crons, 50 subrequests ; 10 ms CPU a verifier pour signature ECDSA/chiffrement aes128gcm pour ~3 abonnements (non teste) | deduction des limites ci-dessus | n/a | n/a | accessed=2026-12-10 | low | practice
- Sync 3 appareils : D1 (quelques centaines de lignes) ou KV largement dans le gratuit ; identification sans Google : jeton secret/cle partagee dans le Worker, aucune source lue sur ce point | deduction | n/a | n/a | accessed=2026-12-10 | low | practice

## GitHub Actions
- Runners standard : gratuits et illimites sur depots publics ; prive 2 000 min/mois (Free) ; usage public reste gratuit apres les changements de tarification 2026 | https://docs.github.com/en/billing/concepts/product-billing/github-actions ; https://resources.github.com/actions/2026-pricing-changes-for-github-actions/ | GitHub | unknown | accessed=2026-12-10 | med | pricing
- Depot public : workflows planifies desactives automatiquement apres 60 jours sans activite du depot ; reactivation manuelle ; mail d'avertissement rapporte par des utilisateurs ; contournements tiers (keepalive, gh-workflow-immortality) | https://docs.github.com/en/actions/how-tos/manage-workflow-runs/disable-and-enable-workflows ; https://github.com/PhrozenByte/gh-workflow-immortality | GitHub / tiers | unknown | accessed=2026-12-10 | med | limit
- Fiabilite cron : GitHub documente retards en forte charge (debut d'heure) et possibilite de runs abandonnes ; retards rapportes 5-30 min en :00, cas extreme 8-14 h et jour saute (discussion communautaire #201738/#185355) ; eviter minute 0 | https://github.com/orgs/community/discussions/201738 ; https://dev.to/morinaga/four-github-actions-cron-timing-bugs-that-silently-broke-my-daily-pipelines-4935 | GitHub community / dev.to | unknown | accessed=2026-12-10 | med | practice
- Stockage abonnements push sans serveur : non traite dans les sources lues (pistes : secret GitHub chiffre, fichier chiffre dans le depot, gist) | n/a | n/a | n/a | accessed=2026-12-10 | low | practice

## Pistes à creuser
- Relire en direct (reseau a autoriser : developers.cloudflare.com, docs.github.com) : limites Workers CPU pour Cron, flux d'inscription (carte), retention D1/KV, page schedule GitHub avec dates.
- Tester @pushforge/builder dans un Worker Free (budget 10 ms CPU), iOS Safari PWA push (iOS 16.4+, installee a l'ecran d'accueil).
- Hybride : cron Cloudflare declenche un workflow_dispatch GitHub ou inversement (precision horaire + keepalive).
- Retours praticiens recents Worker + Web Push en production.

## Introuvable
- Dates de publication de toutes les pages ; lecture directe des docs (fetch bloque).
- Exigence de carte confirmee au flux d'inscription ; CPU exact des Cron Triggers Free ; risque de suspension de compte/pause Cloudflare Free.
- Quota de depots/inactivite hors regle 60 jours ; stockage des abonnements push cote GitHub ; retours praticiens Worker+VAPID.
