// Fixture SYNTHÉTIQUE d'un `daybyday.state` V1 de ~3 mois d'usage (aucune donnée réelle : tous les noms sont inventés).
// Elle reprend les particularités qu'un vrai état peut avoir : accents, apostrophes, emoji, noms longs, deux éléments
// de même nom, habitudes sur des jours variés, Today partiellement coché, Task déjà cochée, habitude retirée de Today.

/** Élément tel que la V1 l'écrit : ni updatedAt ni deviceId. */
export interface V1Item { id: string; type: 'task' | 'habit'; name: string; createdAt: string; daysOfWeek?: number[] }
export interface V1State { backlog: V1Item[]; today: { itemId: string; done: boolean }[]; currentDayKey: string }

/** Jour de l'état figé : un jeudi. */
export const FIXTURE_DAY = '2026-12-10';

function fakeUuid(n: number): string {
  const h = (k: number) => (Math.imul(n + 1, 2654435761 + k) >>> 0).toString(16).padStart(8, '0');
  return `${h(1)}-${h(2).slice(0, 4)}-4${h(3).slice(0, 3)}-a${h(4).slice(0, 3)}-${h(5)}${h(6).slice(0, 4)}`;
}

const TASKS = [
  'Appeler le plombier', 'Renouveler la carte d\'identité', 'Acheter du pain', 'Prendre rendez-vous chez le dentiste',
  'Répondre à la maîtresse de Léa', 'Payer la cantine', 'Réparer le vélo ¯\\_(ツ)_/¯', 'Écrire à tata Jeanine', 'Trier les photos de l\'été',
  'Imprimer les billets de train (Paris → Lyon, vendredi 18 h 42)', 'Rendre les livres à la médiathèque', 'Acheter un cadeau pour Hugo 🎁',
  'Changer l\'ampoule du couloir', 'Déclarer le changement d\'adresse', 'Faire réviser la voiture', 'Acheter du pain', 'Relire le contrat',
  'Envoyer les vœux', 'Plier le linge', 'Commander les filtres de la hotte', 'Vider la boîte mail', 'Réserver le gîte pour février',
  'Passer au pressing', 'Appeler maman', 'Poster le colis', 'Ranger le garage', 'Remplir la déclaration de la cantine', 'Chercher la clé USB',
];
const HABITS: [string, number[]][] = [
  ['Méditer 10 minutes', [0, 1, 2, 3, 4, 5, 6]], ['Marcher 8 000 pas', [1, 2, 3, 4, 5]], ['Lire 20 minutes', [0, 1, 2, 3, 4, 5, 6]],
  ['Sport', [1, 3, 5]], ['Arroser les plantes', [0, 3]], ['Appeler un ami', [6]], ['Étirements', [1, 2, 3, 4, 5, 6, 0]],
  ['Journal de gratitude ✍️', [0, 1, 2, 3, 4, 5, 6]], ['Courses de la semaine', [6]], ['Sortir les poubelles', [2, 5]],
  ['Pas d\'écran après 22 h', [0, 1, 2, 3, 4, 5, 6]], ['Yoga', [2, 4]], ['Préparer le sac de sport', [0, 2, 4]], ['Vitamines', [1, 2, 3, 4, 5]],
  ['Piano 15 minutes', [1, 3, 6]], ['Revue de la semaine', [0]],
];

export function realisticBacklog(): V1Item[] {
  const items: V1Item[] = [];
  let n = 0;
  const day = (k: number) => new Date(Date.UTC(2025, 8, 1 + k * 3, 7 + (k % 5), (k * 11) % 60)).toISOString();
  // Tasks et habitudes entrelacées dans l'ordre de création, comme en vrai usage.
  while (n < TASKS.length + HABITS.length) {
    const habitTurn = n % 5 === 1 && HABITS.length > items.filter((i) => i.type === 'habit').length;
    if (habitTurn) {
      const [name, daysOfWeek] = HABITS[items.filter((i) => i.type === 'habit').length];
      items.push({ id: fakeUuid(n), type: 'habit', name, daysOfWeek, createdAt: day(n) });
    } else if (items.filter((i) => i.type === 'task').length < TASKS.length) {
      items.push({ id: fakeUuid(n), type: 'task', name: TASKS[items.filter((i) => i.type === 'task').length], createdAt: day(n) });
    } else {
      const [name, daysOfWeek] = HABITS[items.filter((i) => i.type === 'habit').length];
      items.push({ id: fakeUuid(n), type: 'habit', name, daysOfWeek, createdAt: day(n) });
    }
    n++;
  }
  return items;
}

/** État V1 du jour FIXTURE_DAY : Today = les habitudes du jeudi (sauf une retirée), plus quatre ajouts, quelques cases cochées. */
export function realisticV1State(): { state: V1State; raw: string } {
  const backlog = realisticBacklog();
  const thursdayHabits = backlog.filter((i) => i.type === 'habit' && !!i.daysOfWeek?.includes(4));
  const removed = thursdayHabits[1]; // retirée de Today par l'utilisateur ce matin
  const habitRows = thursdayHabits.filter((h) => h !== removed).map((h, i) => ({ itemId: h.id, done: i % 2 === 0 }));
  const tasks = backlog.filter((i) => i.type === 'task');
  const taskRows = [tasks[3], tasks[0], tasks[14], tasks[20]].map((t, i) => ({ itemId: t.id, done: i === 1 }));
  const state: V1State = { backlog, today: [...habitRows, ...taskRows], currentDayKey: FIXTURE_DAY };
  return { state, raw: JSON.stringify(state) };
}
