---
id: 1
type: spike
title: "Le serveur gratuit tient-il les notifications, le cron et les quotas ?"
parent: epic-synchronisation
covers: []
context: [_bmad-output/arch-daybyday-v2/arch-daybyday-v2.md, _bmad-output/research-sync-et-push-gratuits-daybyday/research-sync-et-push-gratuits-daybyday.md]
after: []
refined: true
hitl: true
risk: high
---

# Le serveur gratuit tient-il les notifications, le cron et les quotas ?

## Description

Les chiffres de quotas et la faisabilité du push sur Cloudflare Workers gratuit n'ont pas été vérifiés sur les pages officielles. Les lots Synchronisation et Rappels attendent la réponse, qui peut changer la pile.

## Approach

1. Le créateur ouvre un compte Cloudflare gratuit et note si une carte bancaire est demandée.
2. Lire les pages officielles de limites (Workers, D1, Cron Triggers) et noter chaque limite avec sa date.
3. Créer un Worker d'essai qui signe un push VAPID avec une bibliothèque WebCrypto et mesurer le temps CPU.
4. Abonner le téléphone Android du créateur et lui envoyer une notification de test.
5. Déclencher un cron toutes les 10 minutes pendant 3 jours et relever les heures d'envoi.
6. Écrire la décision dans `arch-daybyday-v2` (plan de validation) ; durée maximale : 2 jours de travail, 3 jours de relevé.

## Acceptance Criteria

1. **Compte sans carte :** Confirmer que l'inscription Cloudflare gratuite ne demande aucune carte bancaire.
   Verify : réponse du créateur, notée dans les Notes de ce ticket.
2. **Limites officielles :** Relever les limites Workers, D1 et Cron Triggers sur les pages officielles, avec dates.
   Verify : tableau dans `_bmad-output/initiative-daybyday-v2/tickets/epic-synchronisation/spike-quotas.md`.
3. **Signature des notifications :** Prouver que la signature VAPID tient sous 10 ms de CPU par appel.
   Verify : mesure relevée dans le même fichier.
4. **Notification reçue :** Envoyer une notification de test reçue sur l'Android du créateur.
   Verify : le créateur confirme la réception.
5. **Cron ponctuel :** Mesurer l'écart entre l'heure prévue et l'heure d'envoi sur 3 jours.
   Verify : relevé dans le même fichier ; objectif ± 10 minutes.
6. **Décision enregistrée :** Écrire « Cloudflare retenu » ou le plan B, avec ses conséquences, là où les lots en attente la lisent.
   Verify : section « Validation plan » de `_bmad-output/arch-daybyday-v2/arch-daybyday-v2.md` mise à jour.
7. **Accord du créateur :** Confirmer la décision avec le créateur.
   Verify : ligne « Decision : » datée dans les Notes de l'epic.

## References

- parent — `_bmad-output/initiative-daybyday-v2/tickets/epic-synchronisation/epic-synchronisation.md`
- architecture — `_bmad-output/arch-daybyday-v2/arch-daybyday-v2.md` (AD-5, AD-6, plan de validation tests 1, 2, 3, 8)
- research — `_bmad-output/research-sync-et-push-gratuits-daybyday/research-sync-et-push-gratuits-daybyday.md`

## Notes

- Plan B si Cloudflare échoue : Supabase avec maintien d'activité, ou cron Cloudflare combiné à un workflow GitHub (voir la recherche).
- Le créateur doit être présent pour l'inscription et la réception de la notification.
