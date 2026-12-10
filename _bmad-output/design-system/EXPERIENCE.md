---
name: DayByDay
status: final
sources:
  - ux-system-daybyday-v2.md
  - DESIGN.md
  - ../../daybyday-web/src/app/features/today/today.component.html
  - ../../daybyday-web/src/app/features/backlog/backlog.component.html
updated: 2026-12-10
---

# DayByDay — Experience Spine

> Contrat d'expérience de la V2, complément de [`DESIGN.md`](DESIGN.md) (identité visuelle et tokens). Le périmètre produit reste celui de la V1 ; il pourra s'élargir après le travail d'analyse avec Mary (voir *Open questions* du document de run).

## Foundation

PWA mobile d'abord (installée sur l'écran d'accueil), étendue proprement au bureau. Angular 19, stockage 100 % `localStorage`, aucun compte, aucun réseau requis : **l'app doit fonctionner entièrement hors-ligne**. `DESIGN.md` est la référence visuelle ; ce document décrit la structure et le comportement.

Principe directeur hérité de la V1 : **la simplicité est le produit.** Pas de priorités, tags, historique, calendrier, scores ni séries. Le bento organise l'écran en tuiles de *fonction* ; il ne classe jamais les éléments de l'utilisateur.

Thème : suit le réglage du téléphone (`prefers-color-scheme`) par défaut ; l'utilisateur peut forcer Clair, Sombre ou Auto. Le choix est mémorisé localement. Le sombre est conçu avec ses propres valeurs, pas dérivé du clair.

## Information Architecture

| Surface | Atteinte depuis | Rôle |
|---|---|---|
| Today | Ouverture de l'app, navigation | La journée choisie : progression, liste cochable, actions rapides |
| Today › Depuis le backlog | Tuile « Depuis le backlog » | Chercher dans le backlog et ajouter à Today d'un appui |
| Backlog | Navigation | Liste permanente (Tasks et Habits), recherche, filtres |
| Édition d'un élément | « + » du Backlog, crayon d'une rangée | Créer ou modifier une Task (nom) ou une Habit (nom + jours) |
| Thème | Menu discret de l'en-tête | Clair / Sombre / Auto |

Navigation : pilule flottante à deux destinations (Today, Backlog). Pas de menu latéral. Les écrans secondaires (Édition, Depuis le backlog) s'empilent sur un seul niveau avec un bouton retour `arrow-left`.

Règles de contenu (inchangées depuis la V1) : Task = nom seul ; Habit = nom + au moins un jour de la semaine ; doublons autorisés ; Backlog du plus ancien au plus récent ; Today = habitudes du jour puis éléments choisis, ajoutés à la fin ; aucun tri automatique.

## Voice and Tone

Français, tutoiement évité (forme neutre, impersonnelle). Phrases courtes, sans point d'exclamation, sans pression.

| À faire | À éviter |
|---|---|
| « Rien de prévu aujourd'hui. » | « Vous n'avez rien fait ! » |
| « Ajoutée à Today. » | « Super, tâche ajoutée avec succès ! » |
| « Supprimer du backlog ? Elle sera aussi retirée de Today. » | « Êtes-vous sûr ? » |
| « Choisissez au moins un jour. » | « Erreur de validation. » |

## Component Patterns

Comportement ; l'apparence est dans `DESIGN.md`.

| Composant | Usage | Règles de comportement |
|---|---|---|
| Tuile héros | Today | Affiche la date, « Aujourd'hui » et `n/total`. Non interactive. |
| Rangée de tâche | Today | Appui sur la case = fait / pas fait (réversible le jour même). Appui sur le nom : rien. Bouton `x` = retirer de Today sans supprimer du backlog. |
| Composeur en ligne | Today | S'ouvre depuis « Nouvelle tâche ». Entrée valide, ajoute à Backlog **et** à Today ; reste ouvert pour enchaîner ; `Échap` / bouton ferme. |
| Tuile « Depuis le backlog » | Today | Ouvre la liste de recherche ; un appui sur un élément l'ajoute (marqué « Ajoutée », non ajoutable deux fois le même jour). |
| Rangée de backlog | Backlog | Icône type + nom + jours (habitude). Crayon = éditer, `trash-2` = supprimer (confirmation). |
| Filtres Tâches / Habitudes | Backlog | Bascule d'affichage ; aucun effet sur les données. Ni filtre actif, ni tri persistant ne modifient l'ordre. |
| Sélecteur de jours | Édition d'une Habit | Au moins un jour requis ; Enregistrer désactivé sinon, avec message au-dessus. |
| Bascule Tâche / Habitude | Édition | Changer le type conserve le nom ; passer à Tâche efface les jours après confirmation si déjà saisis. |
| Thème | En-tête | Trois choix ; effet immédiat, sans rechargement. |

## State Patterns

| État | Surface | Traitement |
|---|---|---|
| Today vide | Today | Tuile liste : « Rien de prévu aujourd'hui. » + deux actions (« Nouvelle tâche », « Depuis le backlog »). La tuile héros reste, anneau à 0/0 sans pourcentage. |
| Tout est fait | Today | Anneau plein, sous-titre « Journée terminée. » Pas de confettis ni de message de félicitations. |
| Backlog vide | Backlog | « Votre backlog est vide. Ajoutez ce qui vous passe par la tête. » + bouton « + » en évidence. |
| Recherche sans résultat | Backlog / Depuis le backlog | « Aucun résultat. » Aucune suggestion. |
| Rien à ajouter | Depuis le backlog | « Tout est déjà dans Today. » |
| Changement de jour | Ouverture de l'app | Tasks faites supprimées du Backlog, cases des Habits remises à zéro, habitudes du nouveau jour ajoutées à Today. Aucune notification, aucun récap. |
| Suppression | Backlog | Confirmation en feuille basse : nom de l'élément, « Supprimer » (rouge, seul usage du rouge) / « Annuler ». Retire aussi l'élément de Today. |
| Données illisibles | Au démarrage | Si `localStorage` est corrompu ou indisponible : message neutre « Les données de cet appareil n'ont pas pu être lues. » + « Repartir à zéro » ; jamais de perte silencieuse. |
| Hors-ligne | Partout | Aucun indicateur : l'app est locale par construction. |
| Chargement | Démarrage | Pas de spinner : l'état est synchrone. Squelette de tuiles seulement si le premier rendu dépasse 300 ms. |
| Focus | Partout | Anneau de focus 2 px `primary` décalé de 2 px, visible au clavier. |

## Interaction Primitives

- Appui pour agir. Pas de geste caché obligatoire.
- Glisser-pour-retirer : réservé à un éventuel lot ultérieur ; l'action reste toujours disponible via un bouton.
- Retour haptique léger (`navigator.vibrate(10)`) à l'appui sur une case, si l'appareil le permet et si le mouvement n'est pas réduit.
- Clavier bureau : `N` = nouvelle tâche, `/` = recherche, `Entrée` valide, `Échap` ferme.
- **Interdits :** séries (streaks), scores, badges de compteur de retard, confettis, notifications de relance, carrousels, tri automatique.

## Accessibility Floor

- Contraste WCAG AA vérifié sur tous les couples de texte, clair et sombre (voir `DESIGN.md`).
- Cibles tactiles ≥ 44 × 44 px, vérifiées à 360, 390 px et sur bureau, sans débordement horizontal.
- Chaque icône seule a un nom accessible (`aria-label`) ; les cases sont de vrais `checkbox` avec nom = libellé de la tâche et état annoncé.
- La progression est annoncée en texte (« 2 sur 5 faites »), pas seulement par l'anneau.
- Le thème Auto suit le système en direct ; l'état de couleur n'est jamais le seul indicateur (fait = case remplie + texte barré).
- `prefers-reduced-motion` : aucune animation hors changements d'état instantanés.
- Zoom du texte jusqu'à 200 % sans perte de contenu ; les tuiles passent en une colonne si besoin.
- Ordre de tabulation = ordre de lecture ; la navigation flottante ne masque aucun contenu (marge basse de 96 px).

## Inspiration & Anti-patterns

- **Repris de Apple Fitness / Home (bento) :** des tuiles lisibles d'un coup d'œil, chacune avec une seule fonction.
- **Repris de Things / Sunsama (journée choisie) :** « Today » comme sélection volontaire, pas comme dépotoir.
- **Rejeté — séries et scores (Duolingo, la plupart des apps d'habitudes) :** ils transforment le carnet en dette ; DayByDay valorise le jour présent.
- **Rejeté — priorités, tags, projets (Todoist, Notion) :** la complexité est précisément ce que la V1 refuse.
- **Rejeté — bento décoratif :** une tuile sans fonction propre n'a pas sa place dans la grille.

## Key Flows

### Flow 1 — Choisir sa journée (Léa, lundi matin, dans le métro)

1. Léa ouvre l'app ; Today affiche ses habitudes du lundi (« Sport », « Lire 20 min »).
2. Elle touche « Depuis le backlog » et tape « dentiste » dans la recherche.
3. Elle touche « Appeler le dentiste » : l'élément s'ajoute à la fin de Today et est marqué « Ajoutée ».
4. Elle revient ; la tuile héros affiche 0/3.
5. Elle coche « Lire 20 min » dans le métro.
6. **Climax :** l'anneau avance à 1/3 et la case se remplit en indigo — la journée a commencé sans qu'elle ait rien dû configurer.

Échec : si le backlog est vide, « Depuis le backlog » affiche « Votre backlog est vide » avec un lien vers Backlog.

### Flow 2 — Vider sa tête (Léa, mercredi soir, une idée surgit)

1. Léa ouvre Backlog et touche « + ».
2. Elle laisse « Tâche » sélectionné, tape « Renouveler le passeport » et touche « Enregistrer ».
3. Retour sur Backlog : l'élément est en bas de liste.
4. **Climax :** elle ferme l'app — l'idée est sortie de sa tête, sans décider quand la faire.

Cas Habit : bascule sur « Habitude », sélectionne L et J, « Enregistrer » ; l'habitude apparaît dans Today les lundis et jeudis (et dès aujourd'hui si c'est un de ces jours).

### Flow 3 — Changement de jour (Léa, le lendemain)

1. Léa ouvre l'app après minuit.
2. Les tâches faites hier ont disparu du Backlog ; les habitudes sont décochées ; Today ne contient que les habitudes du jour.
3. **Climax :** page presque vide, nette — la journée est à elle, sans reproche sur hier.

### Flow 4 — Thème sombre (Léa, au lit, 23 h)

1. Le téléphone passe en sombre automatiquement ; DayByDay suit à l'ouverture.
2. Si elle veut forcer le clair, elle ouvre le menu Thème et choisit « Clair » ; l'effet est immédiat et mémorisé.
3. **Climax :** aucun éblouissement, l'indigo clair reste lisible — le sombre est un thème, pas un réglage d'ingénieur.
