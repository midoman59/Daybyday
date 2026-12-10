import { TestBed } from '@angular/core/testing';
import { DayByDayStoreService } from './day-by-day-store.service';
import { DAYBYDAY_CLOCK } from './clock';
import { V1_KEY, V2_KEY } from './journal-storage';
import { nextDateKey } from './paris-date';
import { DayEntry, Item, JournalData } from '../models/item.model';

// Story 3.2 : chaque jour démarre tout seul, sans changement de jour exécuté (E03-REQ-26 à 37).
const MONDAY = Date.parse('2026-12-07T10:00:00Z'); // lundi 7 décembre, 11 h à Paris
const DAY_MS = 86_400_000;
const at = (offset: number) => MONDAY + offset * DAY_MS;
const key = (offset: number) => new Date(at(offset)).toISOString().slice(0, 10);

const task = (id: string, name: string): Item => ({ id, type: 'task', name, createdAt: '2026-11-01T08:00:00.000Z', updatedAt: 1, deviceId: 'd0' });
const habit = (id: string, name: string, daysOfWeek: number[], extra: Partial<Item> = {}): Item =>
  ({ id, type: 'habit', name, daysOfWeek, createdAt: '2026-11-01T08:00:00.000Z', updatedAt: 1, deviceId: 'd0', ...extra }) as Item;
const entry = (date: string, itemId: string, extra: Partial<DayEntry> = {}): DayEntry =>
  ({ date, itemId, done: false, added: true, addedAt: 5, updatedAt: 5, deviceId: 'd0', ...extra });

describe('Début de journée sans changement de jour exécuté (story 3.2)', () => {
  let now: number;

  function launch(): DayByDayStoreService {
    TestBed.resetTestingModule();
    TestBed.configureTestingModule({ providers: [{ provide: DAYBYDAY_CLOCK, useValue: { now: () => now } }] });
    return TestBed.inject(DayByDayStoreService);
  }
  const seed = (items: Item[], entries: DayEntry[] = []) =>
    localStorage.setItem(V2_KEY, JSON.stringify({ version: 2, items, entries } satisfies JournalData));
  const journal = (): JournalData => JSON.parse(localStorage.getItem(V2_KEY)!);
  const names = (s: DayByDayStoreService) => s.today().map((e) => s.getItem(e.itemId)?.name);
  const backlogNames = (s: DayByDayStoreService) => s.backlog().map((i) => i.name);
  const entriesOf = (date: string) => journal().entries.filter((e) => e.date === date);

  beforeEach(() => {
    localStorage.clear();
    now = MONDAY;
  });
  afterEach(() => localStorage.clear());

  it('crée à l\'ouverture l\'entrée du jour des habitudes prévues, non cochée et non ajoutée (E03-REQ-26, 27)', () => {
    seed([habit('h1', 'Sport', [1, 4]), habit('h2', 'Lire', [2]), task('t1', 'Pain')]);
    const s = launch();
    expect(names(s)).toEqual(['Sport']);
    const created = entriesOf(key(0));
    expect(created.length).toBe(1);
    expect(created[0]).toEqual(jasmine.objectContaining({ itemId: 'h1', done: false, added: false }));
    expect('deletedAt' in created[0]).toBeFalse();
    expect(s.backlog().length).toBe(3);
  });

  it('ne crée rien pour une habitude supprimée, ni pour une Task, ni pour un autre jour de la semaine (E03-REQ-26)', () => {
    seed([habit('h1', 'Sport', [1], { deletedAt: 9 }), task('t1', 'Pain'), habit('h2', 'Lire', [3])]);
    const s = launch();
    expect(s.today()).toEqual([]);
    expect(localStorage.getItem(V2_KEY)).toContain('"entries":[]'); // rien à écrire : le journal est resté tel quel
  });

  it('une habitude créée aujourd\'hui pour un autre jour n\'a pas d\'entrée (E03-REQ-26)', () => {
    const s = launch();
    s.addHabit('Yoga', [3]);
    expect(s.today()).toEqual([]);
    s.refreshDay();
    expect(s.today()).toEqual([]);
  });

  it('est idempotent : 100 relances, case cochée entre deux, même texte et aucun doublon (E03-REQ-28)', () => {
    seed([habit('h1', 'Sport', [1]), habit('h2', 'Lire', [1]), task('t1', 'Pain')]);
    let s = launch();
    s.toggleDone('h1');
    const after = localStorage.getItem(V2_KEY)!;
    for (let i = 0; i < 100; i++) {
      s = launch();
      if (i % 10 === 0) {
        s.refreshDay();
      }
    }
    expect(localStorage.getItem(V2_KEY)).toBe(after);
    expect(entriesOf(key(0)).length).toBe(2);
    expect(s.today().map((e) => e.done)).toEqual([true, false]);
  });

  it('refreshDay répété le même jour ne crée ni ne modifie rien (E03-REQ-28)', () => {
    seed([habit('h1', 'Sport', [1])]);
    const s = launch();
    const first = localStorage.getItem(V2_KEY);
    for (let i = 0; i < 100; i++) {
      s.refreshDay();
    }
    expect(localStorage.getItem(V2_KEY)).toBe(first);
  });

  it('deux appareils vides créent des entrées identiques ; la coche l\'emporte au « dernier écrit gagne » (E03-REQ-29)', () => {
    const items = [habit('h1', 'Sport', [1]), habit('h2', 'Lire', [1])];
    seed(items);
    launch();
    const deviceA = journal().entries;
    localStorage.clear();
    seed(items);
    const b = launch();
    const deviceB = journal().entries;
    expect(deviceB).toEqual(deviceA);
    expect(deviceA.every((e) => e.updatedAt === Date.parse('2026-12-06T23:00:00Z') && !e.done && !e.added)).toBeTrue();
    now += 5000;
    b.toggleDone('h1');
    const checked = journal().entries.find((e) => e.itemId === 'h1')!;
    const winner = (x: DayEntry, y: DayEntry) => (x.updatedAt > y.updatedAt || (x.updatedAt === y.updatedAt && x.deviceId > y.deviceId) ? x : y);
    expect(winner(deviceA.find((e) => e.itemId === 'h1')!, checked).done).toBeTrue();
    expect(winner(checked, deviceA.find((e) => e.itemId === 'h1')!).done).toBeTrue(); // dans les deux sens
  });

  it('une habitude retirée de Today ne revient pas, ni à la relance, ni après un aller-retour de date (E03-REQ-30)', () => {
    seed([habit('h1', 'Sport', [1, 2]), habit('h2', 'Lire', [1, 2])]);
    let s = launch();
    s.removeFromToday('h1');
    s = launch();
    expect(names(s)).toEqual(['Lire']);
    now = at(1); // mardi
    s.refreshDay();
    expect(names(s)).toEqual(['Sport', 'Lire']);
    now = at(0);
    s.refreshDay();
    expect(names(s)).toEqual(['Lire']);
    now = at(1);
    s.refreshDay();
    now = at(0);
    s = launch();
    expect(names(s)).toEqual(['Lire']);
    expect(s.backlog().map((i) => i.name)).toEqual(['Sport', 'Lire']);
  });

  it('une habitude retirée par la migration V1 ne revient pas (E03-REQ-30)', () => {
    localStorage.setItem(
      V1_KEY,
      JSON.stringify({
        backlog: [habit('h1', 'Sport', [1]), habit('h2', 'Lire', [1])].map(({ id, type, name, createdAt, ...r }) => ({ id, type, name, createdAt, daysOfWeek: (r as { daysOfWeek: number[] }).daysOfWeek })),
        today: [{ itemId: 'h2', done: false }],
        currentDayKey: key(0),
      }),
    );
    const s = launch();
    expect(names(s)).toEqual(['Lire']);
    s.refreshDay();
    expect(names(launch())).toEqual(['Lire']);
  });

  it('n\'ajoute aucun rattrapage après 5 jours sans ouverture : seules les entrées du jour sont créées (E03-REQ-31)', () => {
    seed([habit('h1', 'Sport', [0, 1, 2, 3, 4, 5, 6])], [entry(key(-5), 'h1', { added: false, done: true })]);
    const s = launch();
    const dates = journal().entries.map((e) => e.date);
    expect(dates).toEqual([key(-5), key(0)]);
    expect(names(s)).toEqual(['Sport']);
    expect(s.today()[0].done).toBeFalse(); // décochée, comme à chaque nouveau jour V1
  });

  it('aucun élément ni entrée existant n\'est modifié ni supprimé par le changement de date (E03-REQ-32)', () => {
    const items = [task('t1', 'Pain'), task('t2', 'Lait'), habit('h1', 'Sport', [1, 2])];
    seed(items, [entry(key(0), 't1', { done: true }), entry(key(0), 't2'), entry(key(0), 'h1', { added: false, done: true })]);
    const s = launch();
    const before = journal();
    now = at(1);
    s.refreshDay();
    const after = journal();
    expect(after.items).toEqual(before.items);
    expect(after.entries.slice(0, before.entries.length)).toEqual(before.entries);
    expect(after.entries.length).toBe(before.entries.length + 1); // seule l'entrée neuve de l'habitude
  });

  it('suit le jour sauté : quatre jours plus tard, Today ne montre que le jour courant (E03-REQ-31, 33)', () => {
    seed([habit('h1', 'Sport', [1]), habit('h2', 'Lire', [5])], []);
    const s = launch();
    expect(names(s)).toEqual(['Sport']);
    now = at(4); // vendredi
    s.refreshDay();
    expect(names(s)).toEqual(['Lire']);
    expect(s.todayKey()).toBe(key(4));
    expect(journal().entries.map((e) => e.date)).toEqual([key(0), key(4)]);
  });

  describe('Backlog calculé depuis le journal', () => {
    const items = [task('t1', 'Pain'), habit('h1', 'Sport', [0, 1, 2, 3, 4, 5, 6]), task('t2', 'Lait'), task('t3', 'Dentiste')];

    it('exclut une Task cochée hier, garde une Habit cochée des jours passés (E03-REQ-34, 35)', () => {
      seed(items, [entry(key(-1), 't1', { done: true }), entry(key(-1), 'h1', { done: true, added: false }), entry(key(-2), 'h1', { done: true, added: false })]);
      const s = launch();
      expect(backlogNames(s)).toEqual(['Sport', 'Lait', 'Dentiste']);
    });

    it('garde une Task cochée aujourd\'hui jusqu\'au lendemain (E03-REQ-36)', () => {
      seed(items);
      const s = launch();
      s.addToToday('t1');
      s.toggleDone('t1');
      expect(backlogNames(s)).toEqual(['Pain', 'Sport', 'Lait', 'Dentiste']);
      expect(names(s)).toEqual(['Sport', 'Pain']);
      now = at(1);
      s.refreshDay();
      expect(backlogNames(s)).toEqual(['Sport', 'Lait', 'Dentiste']);
      expect(names(s)).toEqual(['Sport']); // Sport décochée, Pain absente
      expect(s.today()[0].done).toBeFalse();
    });

    it('garde toute Task non cochée dans les Today passés, absente de Today (E03-REQ-37)', () => {
      seed(items, [entry(key(-1), 't2', { done: false }), entry(key(-3), 't3', { done: false })]);
      const s = launch();
      expect(backlogNames(s)).toContain('Lait');
      expect(backlogNames(s)).toContain('Dentiste');
      expect(names(s)).not.toContain('Lait');
    });

    it('ignore l\'entrée cochée d\'hier si elle est marquée supprimée (E03-REQ-34)', () => {
      seed(items, [entry(key(-1), 't1', { done: true, deletedAt: 7 })]);
      expect(backlogNames(launch())).toContain('Pain');
    });

    it('lundi coché, mardi : Task disparue, Habit présente et décochée, ouvrir deux fois de plus ne change rien (Verify)', () => {
      seed(items);
      let s = launch();
      s.addToToday('t1');
      s.toggleDone('t1');
      s.toggleDone('h1');
      now = at(1);
      s = launch();
      const raw = localStorage.getItem(V2_KEY);
      expect(backlogNames(s)).toEqual(['Sport', 'Lait', 'Dentiste']);
      expect(names(s)).toEqual(['Sport']);
      expect(s.today()[0].done).toBeFalse();
      launch();
      launch();
      expect(localStorage.getItem(V2_KEY)).toBe(raw);
    });

    it('une ligne d\'aujourd\'hui ne disparaît jamais par le calcul du Backlog (INV-1)', () => {
      seed(items, [entry(key(-1), 't1', { done: true }), entry(key(0), 't1', { done: true })]);
      const s = launch();
      expect(backlogNames(s)).not.toContain('Pain');
      expect(names(s)).toEqual(['Sport', 'Pain']);
    });
  });

  describe('Horloge, minuit et changement d\'heure', () => {
    it('une horloge qui recule ne crée ni ne supprime rien et Today suit la date de Paris (E03-REQ-31, 32)', () => {
      seed([habit('h1', 'Sport', [1, 2, 3]), task('t1', 'Pain')]);
      const s = launch();
      now = at(2); // mercredi
      s.refreshDay();
      s.addToToday('t1');
      s.toggleDone('t1');
      const before = localStorage.getItem(V2_KEY);
      now = at(1); // l'horloge recule d'un jour
      s.refreshDay();
      expect(s.todayKey()).toBe(key(1));
      expect(localStorage.getItem(V2_KEY)).toBe(before);
      expect(names(s)).toEqual([]); // pas d'entrée du mardi et aucune n'est créée dans le passé des données
      expect(backlogNames(s)).toEqual(['Sport', 'Pain']); // la coche du mercredi n'est pas « avant aujourd'hui »
      now = at(2);
      s.refreshDay();
      expect(names(s)).toEqual(['Sport', 'Pain']);
    });

    it('minuit de Paris : 21 h 59 min 59 s UTC le 24 octobre est encore le 24, 22 h 00 est le 25 (heure d\'été -> hiver)', () => {
      seed([habit('h1', 'Dimanche', [0]), habit('h2', 'Samedi', [6])]);
      now = Date.parse('2026-10-24T21:59:59Z');
      const s = launch();
      expect(names(s)).toEqual(['Samedi']);
      now = Date.parse('2026-10-24T22:00:00Z');
      s.refreshDay();
      expect(s.todayKey()).toBe('2026-10-25');
      expect(names(s)).toEqual(['Dimanche']);
      expect(entriesOf('2026-10-25')[0].updatedAt).toBe(Date.parse('2026-10-24T22:00:00Z'));
      now = Date.parse('2026-10-25T22:59:59Z'); // la journée du 25 dure 25 h
      s.refreshDay();
      expect(s.todayKey()).toBe('2026-10-25');
      now = Date.parse('2026-10-25T23:00:00Z');
      s.refreshDay();
      expect(s.todayKey()).toBe('2026-10-26');
    });

    it('minuit de Paris au printemps : 22 h 59 min 59 s UTC le 28 mars est le 28, 23 h 00 est le 29', () => {
      seed([habit('h1', 'Dimanche', [0]), habit('h2', 'Samedi', [6])]);
      now = Date.parse('2026-03-28T22:59:59Z');
      const s = launch();
      expect(names(s)).toEqual(['Samedi']);
      now = Date.parse('2026-03-28T23:00:00Z');
      s.refreshDay();
      expect(s.todayKey()).toBe('2026-03-29');
      expect(names(s)).toEqual(['Dimanche']);
      expect(entriesOf('2026-03-29')[0].updatedAt).toBe(Date.parse('2026-03-28T23:00:00Z'));
      now = Date.parse('2026-03-29T21:59:59Z'); // la journée du 29 dure 23 h
      s.refreshDay();
      expect(s.todayKey()).toBe('2026-03-29');
      now = Date.parse('2026-03-29T22:00:00Z');
      s.refreshDay();
      expect(s.todayKey()).toBe('2026-03-30');
    });

    it('parcourt les deux dimanches de changement d\'heure heure par heure sans jour manquant ni doublon', () => {
      seed([habit('h1', 'Tous', [0, 1, 2, 3, 4, 5, 6])]);
      for (const [start, days] of [['2026-03-27T12:00:00Z', 4], ['2026-10-23T12:00:00Z', 4]] as const) {
        localStorage.clear();
        seed([habit('h1', 'Tous', [0, 1, 2, 3, 4, 5, 6])]);
        now = Date.parse(start);
        const s = launch();
        const seen: string[] = [s.todayKey()];
        for (let h = 1; h <= days * 24; h++) {
          now = Date.parse(start) + h * 3_600_000;
          s.refreshDay();
          if (s.todayKey() !== seen[seen.length - 1]) {
            expect(s.todayKey()).toBe(nextDateKey(seen[seen.length - 1])); // jamais de jour sauté ni répété
            seen.push(s.todayKey());
          }
        }
        expect(seen.length).toBe(days + 1);
        expect(journal().entries.length).toBe(days + 1);
        expect(new Set(journal().entries.map((e) => e.date)).size).toBe(days + 1);
      }
    });

    it('un appareil réglé dans un autre fuseau suit la date de Paris (E03-REQ-26, INV-1)', () => {
      seed([habit('h1', 'Dimanche', [0])]);
      now = Date.parse('2026-12-05T23:30:00Z'); // samedi 23 h 30 UTC = dimanche 0 h 30 à Paris
      expect(names(launch())).toEqual(['Dimanche']);
    });
  });

  describe('Surveillance du changement de jour (E03-REQ-33)', () => {
    beforeEach(() => jasmine.clock().install());
    afterEach(() => jasmine.clock().uninstall());

    it('minuit de Paris : le minuteur rafraîchit Today sans action', () => {
      seed([habit('h1', 'Sport', [1]), habit('h2', 'Lire', [2])]);
      now = Date.parse('2026-12-07T22:59:30Z'); // lundi 23 h 59 min 30 s à Paris
      const s = launch();
      s.watchDayChange();
      expect(names(s)).toEqual(['Sport']);
      now = Date.parse('2026-12-07T23:00:00Z');
      jasmine.clock().tick(30_300);
      expect(s.todayKey()).toBe('2026-12-08');
      expect(names(s)).toEqual(['Lire']);
    });

    it('un minuteur en avance se ré-arme sans rien changer', () => {
      seed([habit('h1', 'Sport', [1]), habit('h2', 'Lire', [2])]);
      now = Date.parse('2026-12-07T22:59:30Z');
      const s = launch();
      s.watchDayChange();
      now = Date.parse('2026-12-07T22:59:59Z'); // le minuteur tire avant minuit
      jasmine.clock().tick(30_300);
      expect(s.todayKey()).toBe('2026-12-07');
      now = Date.parse('2026-12-07T23:00:01Z');
      jasmine.clock().tick(1_300);
      expect(s.todayKey()).toBe('2026-12-08');
    });

    it('retour au premier plan après plusieurs jours : seule la date courante est montrée', () => {
      seed([habit('h1', 'Sport', [1]), habit('h2', 'Lire', [5])]);
      const s = launch();
      s.watchDayChange();
      now = at(4);
      spyOnProperty(document, 'visibilityState').and.returnValue('visible');
      document.dispatchEvent(new Event('visibilitychange'));
      expect(s.todayKey()).toBe(key(4));
      expect(names(s)).toEqual(['Lire']);
    });

    it('ne fait rien tant que la page est cachée', () => {
      seed([habit('h1', 'Sport', [1]), habit('h2', 'Lire', [2])]);
      const s = launch();
      s.watchDayChange();
      now = at(1);
      spyOnProperty(document, 'visibilityState').and.returnValue('hidden');
      document.dispatchEvent(new Event('visibilitychange'));
      expect(s.todayKey()).toBe(key(0));
    });

    it('lit d\'abord ce qu\'un autre onglet a écrit avant de créer les habitudes (pas de doublon, pas d\'écrasement)', () => {
      seed([habit('h1', 'Sport', [1, 2])]);
      const s = launch();
      now = at(1);
      // L'autre onglet a déjà créé l'entrée de mardi et l'a cochée.
      const other = journal();
      other.entries.push(entry(key(1), 'h1', { added: false, done: true, updatedAt: at(1) + 5, deviceId: 'autre' }));
      localStorage.setItem(V2_KEY, JSON.stringify(other));
      s.refreshDay();
      expect(entriesOf(key(1)).length).toBe(1);
      expect(s.today()).toEqual([{ itemId: 'h1', done: true }]);
    });
  });

  it('Today : habitudes du jour d\'abord, dans l\'ordre du Backlog, puis les ajouts dans l\'ordre d\'ajout (INV-2)', () => {
    seed([task('t1', 'Pain'), habit('h1', 'Sport', [1]), task('t2', 'Lait'), habit('h2', 'Lire', [1])]);
    const s = launch();
    s.addToToday('t2');
    s.addToToday('t1');
    expect(names(s)).toEqual(['Sport', 'Lire', 'Lait', 'Pain']);
    s.toggleDone('h2');
    s.toggleDone('t1');
    expect(names(s)).toEqual(['Sport', 'Lire', 'Lait', 'Pain']);
  });

  it('une habitude supprimée du Backlog dans la journée ne revient pas à la relance (E03-REQ-30, 21)', () => {
    seed([habit('h1', 'Sport', [1])]);
    const s = launch();
    s.deleteItem('h1');
    expect(names(launch())).toEqual([]);
  });
});
