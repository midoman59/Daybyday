- source_plan: `_bmad-output/initiative-daybyday-v2/tickets/epic-journal-par-jour/tickets/story-chaque-jour-demarre-tout-seul-sans-changement-de-jour-execut-plan.md`
  summary: Une entrée datée d'un jour futur (horloge de l'appareil réglée en avance puis corrigée, ou V1 migrée d'un fuseau en avance sur Paris) empêche la création des habitudes jusqu'à ce que la date de Paris la rattrape.
  evidence: `ensureHabitEntries` ne crée rien tant qu'une entrée existe après la date courante (choix pour ne rien inventer dans le passé des données quand l'horloge recule) ; Today reste utilisable (ajout manuel), rien n'est perdu ; à revoir avec la synchronisation (lot 6) qui pourra rapporter des dates futures d'un autre appareil.
- source_plan: `_bmad-output/initiative-daybyday-v2/tickets/epic-journal-par-jour/tickets/story-chaque-jour-demarre-tout-seul-sans-changement-de-jour-execut-plan.md`
  summary: Deux onglets qui écrivent à la même milliseconde : le dernier écrit gagne (pas de verrou possible avec localStorage).
  evidence: la création des habitudes est déterministe (mêmes octets), donc sans effet ; une coche faite dans la même milliseconde qu'une création ou qu'une autre action de l'autre onglet peut être écrasée (fenêtre de quelques microsecondes entre relecture et écriture).
- source_plan: `_bmad-output/initiative-daybyday-v2/tickets/epic-journal-par-jour/tickets/story-un-an-de-journal-sans-regression-ni-derive-plan.md`
  summary: La purge d'un an est irréversible : aucune copie des enregistrements purgés n'existe.
  evidence: `daybyday.state` ne sauvegarde que l'état d'avant la migration ; une horloge fausse pendant une session où l'utilisateur agit fait purger selon cette date (le garde-fou n'attrape que l'inactivité de plus de 31 jours). À traiter avec le lot 4 (export) ou le lot 6 (serveur comme copie).
- source_plan: `_bmad-output/initiative-daybyday-v2/tickets/epic-journal-par-jour/tickets/story-un-an-de-journal-sans-regression-ni-derive-plan.md`
  summary: Le lot 6 devra transporter la purge : un appareil qui synchronise un journal complet ne doit pas ressusciter des entrées purgées ailleurs.
  evidence: la purge supprime sans marqueur (E03-REQ-38 à 40) ; une synchronisation « dernier écrit gagne » renverrait les entrées de plus d'un an d'un appareil non purgé, qui seraient repurgées à l'ouverture ; sans effet visible mais coût en stockage et en réseau.
- source_plan: `_bmad-output/initiative-daybyday-v2/tickets/epic-suivi/tickets/story-je-vois-ma-semaine-d-un-coup-d-il-dans-le-suivi-plan.md`
  summary: `ng test` complet se déconnecte parfois de Karma (aucun message pendant 30 s) dans l'environnement de build ; envisager `browserNoActivityTimeout` plus long ou alléger les tests de parité V1.
  evidence: 2 passages complets sur 4 ont fini en DISCONNECTED (à 54, 75 ou 191 tests sur 215) alors que les sous-ensembles (70 + 145) et un passage complet passent ; les tests de parité de la story 3.3 durent ~6 s chacun.
