---
id: 1
type: story
title: "Une vieille idée du Backlog m'est proposée chaque jour"
parent: epic-et-celle-la
covers: [E05-REQ-01, E05-REQ-02, E05-REQ-03, E05-REQ-04, E05-REQ-05, E05-REQ-06, E05-REQ-07, E05-REQ-08, E05-REQ-09, E05-REQ-10, E05-REQ-11, E05-REQ-12, E05-REQ-13, E05-REQ-14, E05-REQ-15, E05-REQ-16, E05-REQ-17, E05-REQ-18, E05-REQ-19, E05-REQ-20, E05-REQ-21]
invariants: [INV-1, INV-3, INV-4, INV-6]
context: [_bmad-output/design-system/DESIGN.md, _bmad-output/design-system/EXPERIENCE.md, _bmad-output/design-system/.working/screens-2.html, _bmad-output/arch-daybyday-v2/arch-daybyday-v2.md, daybyday-web/src/app/core/models/item.model.ts, daybyday-web/src/app/core/services/day-by-day-store.service.ts, daybyday-web/src/app/core/services/journal-storage.ts, daybyday-web/src/app/features/today/today.component.html]
after: [epic-suivi]
refined: true
hitl: false
risk: medium
---

# Une vieille idée du Backlog m'est proposée chaque jour

## Description

Today propose chaque jour une vieille tâche du Backlog, la même sur tous les appareils, dans la tuile « Et celle-là ? » ; « Aujourd'hui » l'ajoute à Today et la tuile disparaît jusqu'au lendemain.

## Requirements

- **E05-REQ-01 — Tâches seulement :** La tuile shall ne proposer que des Tasks, jamais une Habit.
- **E05-REQ-02 — Hors de Today :** La tuile shall ne pas proposer une Task qui a déjà une ligne non supprimée dans Today aujourd'hui.
- **E05-REQ-03 — Vieille idée :** La tuile shall ne proposer qu'une Task du Backlog affiché, créée il y a au moins 7 jours à Paris.
- **E05-REQ-04 — Même choix partout :** Pour une même date et un même Backlog, la tuile shall proposer la même Task sur tout appareil, quel que soit l'ordre de lecture.
- **E05-REQ-05 — Date de Paris :** La tuile shall déterminer la date du choix en Europe/Paris, quel que soit le fuseau de l'appareil.
- **E05-REQ-06 — Choix varié :** Sur 30 dates consécutives avec dix candidates, la tuile shall proposer au moins cinq Tasks différentes.
- **E05-REQ-07 — Candidate disparue :** IF la Task proposée cesse d'être candidate sans action sur la tuile, THEN Today shall proposer la candidate suivante dans l'ordre du choix.
- **E05-REQ-08 — Aucune candidate :** IF aucune Task n'est candidate, THEN Today shall n'afficher ni tuile ni texte à sa place.
- **E05-REQ-09 — Une par jour :** Today shall afficher au plus une tuile « Et celle-là ? » par date.
- **E05-REQ-10 — Contenu :** La tuile shall afficher l'icône `lightbulb`, le libellé « Et celle-là ? », le nom de la Task, son ancienneté et les actions.
- **E05-REQ-11 — Ancienneté :** La tuile shall formuler l'ancienneté en jours, semaines ou mois, comme « Dans le backlog depuis 7 semaines. », sans mot de retard.
- **E05-REQ-12 — Emplacement :** La tuile shall s'afficher sur Today seulement, sur deux colonnes, entre la liste du jour et les tuiles d'action.
- **E05-REQ-13 — Aujourd'hui :** WHEN l'utilisateur touche « Aujourd'hui », le store shall ajouter la Task en fin de Today, non cochée.
- **E05-REQ-14 — Enregistrement :** WHEN l'utilisateur touche une action de la tuile, le store shall enregistrer la date, la Task, l'action, updatedAt et deviceId.
- **E05-REQ-15 — Un enregistrement par date :** Le store shall conserver au plus un enregistrement de la tuile par date.
- **E05-REQ-16 — Disparue jusqu'au lendemain :** IF un enregistrement existe pour la date du jour, THEN Today shall n'afficher aucune tuile, même après rechargement.
- **E05-REQ-17 — Annonce :** WHEN l'utilisateur touche « Aujourd'hui », Today shall annoncer « Ajoutée à Today. » en `aria-live="polite"` sans déplacer le focus.
- **E05-REQ-18 — Journal existant :** IF le journal enregistré n'a aucun enregistrement de la tuile, THEN le store shall le lire comme vide et garder tous ses éléments et entrées.
- **E05-REQ-19 — Changement de jour :** WHEN la date de Paris change pendant que Today est ouvert, la tuile shall se recalculer pour la nouvelle date.
- **E05-REQ-20 — Calcul local :** La tuile shall calculer son choix sur l'appareil, sans requête réseau.
- **E05-REQ-21 — Cibles et contraste :** Chaque action de la tuile shall mesurer au moins 44 × 44 px et atteindre le contraste WCAG AA, en clair et en sombre.

## Invariants & Boundaries

- Binding invariants : `INV-1` (Today du jour), `INV-3` (hors-ligne), `INV-4` (cibles 44 px, contrastes AA), `INV-6` (ni série, ni score, ni rouge, ni mot de retard).
- Must not change : l'ordre du Backlog, les actions de la V1, l'écran « Depuis le backlog », la bulle et la célébration de Today, `daybyday.state` et le contenu existant de `daybyday.v2`.
- Hors périmètre : « Garder » et « Jeter » (story 2) : entre les deux stories, la tuile n'affiche que « Aujourd'hui » ; synchronisation (lot 6).

## Verification

| Case / ID | Input / Condition | Expected Observable Output | Check Method |
| --- | --- | --- | --- |
| E05-REQ-01, 02, 03 | Backlog de test : une Habit ancienne, une Task déjà dans Today, des Tasks de 6 et de 7 jours, une Task de 10 jours | Seule la Task de 7 jours ou plus, hors Today et non Habit est candidate (6 jours : non, 7 jours : oui) | Test unitaire du choix avec horloge |
| E05-REQ-04, 05 | Deux stores, mêmes éléments lus dans deux ordres différents ; instant 23 h 30 UTC la veille | Même Task proposée ; la date retenue est celle de Paris | Test unitaire avec horloge et ordres permutés |
| E05-REQ-06 | Dix candidates, 30 dates consécutives | Au moins cinq Tasks différentes proposées | Test unitaire |
| E05-REQ-07, 08 | La Task proposée est ajoutée à Today depuis un autre écran ; puis plus aucune candidate | Candidate suivante proposée ; sans candidate, aucune tuile ni texte | Test de composant |
| E05-REQ-09, 10, 11, 12 | Today avec candidates ; Backlog et Suivi ouverts | Une seule tuile, entre la liste et les tuiles d'action : icône `lightbulb`, « Et celle-là ? », nom, ancienneté (49 jours : « Dans le backlog depuis 7 semaines. », 9 jours : « 9 jours », 70 jours : « 2 mois »), action ; absente de Backlog et de Suivi | Test de composant |
| E05-REQ-13, 14, 15 | Toucher « Aujourd'hui » | Entrée de la Task en fin de Today, non cochée ; un enregistrement (date, Task, action, updatedAt, deviceId) ; une seconde écriture le même jour remplace le premier | Tests unitaire et de composant |
| E05-REQ-16 | Après l'action, recharger l'app ; puis date du lendemain | Aucune tuile le jour même ; une tuile le lendemain | Test avec rechargement du store et horloge |
| E05-REQ-17 | Toucher « Aujourd'hui » | Texte « Ajoutée à Today. » dans une région `aria-live="polite"`, focus inchangé | Test de composant |
| E05-REQ-18 | Journal V2 enregistré sans liste d'enregistrements (copie de la fixture réaliste de la story 3.3) | Mêmes éléments et entrées, aucune erreur, aucune écriture avant la première action | Test unitaire sur la fixture |
| E05-REQ-19 | Horloge avancée de minuit de Paris, Today ouvert | La tuile se recalcule pour la nouvelle date | Test de composant avec horloge |
| E05-REQ-20 | Réseau coupé | Choix et action sans requête | Test avec espion réseau |
| E05-REQ-21 | 360, 390 et 1200 px, clair et sombre | Bouton d'au moins 44 × 44 px, contrastes AA | Test de mise en page et de contraste (méthode du lot 1) |

Verify : avec un Backlog de test, Today propose chaque jour une seule vieille tâche, la même sur deux stores, « Aujourd'hui » l'ajoute à Today, et la tuile ne revient ni après rechargement ni avant le lendemain.

## References

- parent — `_bmad-output/initiative-daybyday-v2/tickets/epic-et-celle-la/epic-et-celle-la.md`, sections Requirements et Notes
- design — `_bmad-output/design-system/DESIGN.md` (Tuile « Et celle-là ? »)
- design — `_bmad-output/design-system/EXPERIENCE.md` (Information Architecture, Voice and Tone, Accessibility Floor)
- design — `_bmad-output/design-system/.working/screens-2.html` (tuile `#again`)
- architecture — `_bmad-output/arch-daybyday-v2/arch-daybyday-v2.md` (AD-2, AD-3, AD-9)
- story — `_bmad-output/initiative-daybyday-v2/tickets/epic-journal-par-jour/tickets/story-un-an-de-journal-sans-regression-ni-derive.md` (fixture réaliste, purge, volume)

## Notes

- Assumption : le choix prend, parmi les candidates, celle dont l'empreinte FNV-1a 32 bits de « date|identifiant » est la plus petite (égalité : plus petit identifiant). Le choix ne dépend ni de l'ordre ni du nombre de candidates.
- Assumption : les enregistrements de la tuile forment une liste facultative dans `daybyday.v2` (même `version: 2`), lue comme vide si absente ; un par date, dernier écrit gagne comme AD-2. La purge d'un an est livrée par la story 2.
- Assumption : l'ancienneté se calcule en jours civils de Paris depuis `createdAt` ; jours de 7 à 13, semaines de 14 à 62 jours, mois à partir de 63 jours (mois de 30 jours).
- Assumption : l'annonce « Ajoutée à Today. » s'affiche brièvement dans Today et sa région `aria-live` ; sa forme visuelle suit la bulle de la story 2.1, sans la confondre avec elle.
- Risque moyen, `plan_checkpoint` : la story étend le format du journal que lit toute l'app. Contrôle au-delà des critères : après une action de la tuile, relire la fixture réaliste de la story 3.3 ; elle doit garder exactement ses éléments et ses entrées, avec un seul enregistrement de plus.
- À signaler au lot 6 : le journal compte une nouvelle liste à transporter (voir l'epic, Notes).
