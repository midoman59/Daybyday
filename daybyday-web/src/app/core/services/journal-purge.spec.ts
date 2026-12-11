import { TestBed } from '@angular/core/testing';
import { DayByDayStoreService } from './day-by-day-store.service';
import { DAYBYDAY_CLOCK } from './clock';
import { V1_KEY, V2_KEY } from './journal-storage';
import { IDLE_GUARD_DAYS, purgeJournal } from './journal-purge';
import { shiftDateKey, startOfParisDay } from './paris-date';
import { DayEntry, Item, JournalData } from '../models/item.model';

// Story 3.3 : purge d'un an sans changer le Backlog (E03-REQ-38, 39, 40).
const TODAY = '2026-12-07'; // lundi
const NOW = Date.parse('2026-12-07T10:00:00Z');
const ago = (days: number) => shiftDateKey(TODAY, -days);
const msAgo = (days: number) => startOfParisDay(ago(days)) + 3_600_000; // 1 h après minuit de Paris, J−days

const task = (id: string, extra: Partial<Item> = {}): Item =>
  ({ id, type: 'task', name: `Task ${id}`, createdAt: '2025-01-01T08:00:00.000Z', updatedAt: 1, deviceId: 'd0', ...extra }) as Item;
const habit = (id: string, daysOfWeek: number[], extra: Partial<Item> = {}): Item =>
  ({ id, type: 'habit', name: `Habit ${id}`, daysOfWeek, createdAt: '2025-01-01T08:00:00.000Z', updatedAt: 1, deviceId: 'd0', ...extra }) as Item;
const entry = (date: string, itemId: string, extra: Partial<DayEntry> = {}): DayEntry =>
  ({ date, itemId, done: false, added: true, addedAt: 5, updatedAt: 5, deviceId: 'd0', ...extra });
const data = (items: Item[], entries: DayEntry[]): JournalData => ({ version: 2, items, entries });

describe('Purge d\'un an du journal (story 3.3)', () => {
  describe('purgeJournal (fonction pure)', () => {
    it('supprime les entrées de plus de 365 jours et garde les autres (E03-REQ-38)', () => {
      const items = [habit('h', [1])];
      const entries = [364, 365, 366, 400].map((d) => entry(ago(d), 'h'));
      const r = purgeJournal(data(items, entries), TODAY);
      expect(r.changed).toBeTrue();
      expect(r.data.entries.map((e) => e.date)).toEqual([ago(364), ago(365)]);
      expect(r.stats.entries).toBe(2);
      expect(r.data.items).toEqual(items);
    });

    it('supprime les marqueurs de plus d\'un an, éléments et entrées, pas ceux de 364 jours (E03-REQ-39)', () => {
      const items = [task('old', { deletedAt: msAgo(366) }), task('recent', { deletedAt: msAgo(364) }), task('live')];
      const entries = [
        entry(ago(10), 'live', { deletedAt: msAgo(366) }), // entrée récente mais marquée supprimée il y a plus d'un an (horloge ou import)
        entry(ago(10), 'live', { deletedAt: msAgo(364) }), // même clé : écartée par la déduplication du fichier, ici deux cas séparés ci-dessous
      ];
      const r1 = purgeJournal(data(items, [entries[0]]), TODAY);
      expect(r1.data.items.map((i) => i.id)).toEqual(['recent', 'live']);
      expect(r1.data.entries).toEqual([]);
      const r2 = purgeJournal(data(items, [entries[1]]), TODAY);
      expect(r2.data.entries.length).toBe(1);
    });

    it('supprime avec un élément purgé ses entrées restantes, mais ne touche pas aux entrées d\'un élément vivant (E03-REQ-39)', () => {
      const items = [task('gone', { deletedAt: msAgo(400) }), habit('h', [1])];
      const entries = [entry(ago(20), 'gone', { deletedAt: msAgo(400) }), entry(ago(20), 'h'), entry(TODAY, 'h')];
      const r = purgeJournal(data(items, entries), TODAY);
      expect(r.data.items.map((i) => i.id)).toEqual(['h']);
      expect(r.data.entries.map((e) => e.itemId)).toEqual(['h', 'h']);
    });

    it('supprime la Task cochée il y a plus d\'un an avec son entrée, garde l\'Habit et la Task non cochée (E03-REQ-40)', () => {
      const items = [task('done'), habit('h', [1]), task('open')];
      const entries = [
        entry(ago(400), 'done', { done: true }),
        entry(ago(400), 'h', { done: true }),
        entry(ago(400), 'open'), // non cochée : reste au Backlog
      ];
      const r = purgeJournal(data(items, entries), TODAY);
      expect(r.data.items.map((i) => i.id)).toEqual(['h', 'open']);
      expect(r.data.entries).toEqual([]);
      expect(r.stats.tasks).toBe(1);
    });

    it('ne supprime pas la Task si une entrée cochée de moins d\'un an la cache encore (Backlog inchangé)', () => {
      const items = [task('t')];
      const entries = [entry(ago(400), 't', { done: true }), entry(ago(100), 't', { done: true })];
      const r = purgeJournal(data(items, entries), TODAY);
      expect(r.data.items.map((i) => i.id)).toEqual(['t']);
      expect(r.data.entries.map((e) => e.date)).toEqual([ago(100)]);
    });

    it('prudence : une Task qui a une ligne vivante aujourd\'hui garde son entrée cochée ancienne et n\'est pas supprimée', () => {
      const items = [task('t')];
      const entries = [entry(ago(400), 't', { done: true }), entry(TODAY, 't')];
      const r = purgeJournal(data(items, entries), TODAY);
      expect(r.data.items.map((i) => i.id)).toEqual(['t']);
      expect(r.data.entries.length).toBe(2);
      expect(r.changed).toBeFalse();
    });

    it('une Task déjà supprimée (marqueur récent) ne déclenche rien de plus, et une entrée cochée supprimée n\'en déclenche pas non plus', () => {
      const items = [task('gone', { deletedAt: msAgo(10) }), task('t')];
      const entries = [entry(ago(400), 'gone', { done: true }), entry(ago(400), 't', { done: true, deletedAt: msAgo(400) })];
      const r = purgeJournal(data(items, entries), TODAY);
      expect(r.data.items.map((i) => i.id)).toEqual(['gone', 't']); // t reste : son entrée cochée était déjà supprimée
      expect(r.data.entries).toEqual([]);
    });

    it('ne touche ni aux entrées d\'aujourd\'hui, ni aux futures, et renvoie le même objet s\'il n\'y a rien à purger', () => {
      const d = data([habit('h', [1])], [entry(TODAY, 'h'), entry(shiftDateKey(TODAY, 3), 'h'), entry(ago(365), 'h')]);
      const r = purgeJournal(d, TODAY);
      expect(r.changed).toBeFalse();
      expect(r.data).toBe(d);
    });
  });

  describe('dans le store', () => {
    let now: number;
    function launch(): DayByDayStoreService {
      TestBed.resetTestingModule();
      TestBed.configureTestingModule({ providers: [{ provide: DAYBYDAY_CLOCK, useValue: { now: () => now } }] });
      return TestBed.inject(DayByDayStoreService);
    }
    const seed = (d: JournalData) => localStorage.setItem(V2_KEY, JSON.stringify(d));
    const journal = (): JournalData => JSON.parse(localStorage.getItem(V2_KEY)!);
    beforeEach(() => {
      localStorage.clear();
      now = NOW;
    });
    afterEach(() => localStorage.clear());

    it('purge à l\'ouverture sans changer le Backlog ni Today, et écrit le résultat (E03-REQ-38 à 40)', () => {
      const items = [task('done'), habit('h', [0, 1, 2, 3, 4, 5, 6]), task('open'), task('yday')];
      const entries = [
        entry(ago(400), 'done', { done: true }),
        entry(ago(400), 'h', { done: true }),
        entry(ago(366), 'open'),
        entry(ago(364), 'h', { done: true }),
        entry(ago(1), 'yday', { done: true }),
        entry(ago(1), 'h'),
      ];
      seed(data(items, entries));
      const reference = { backlog: ['Habit h', 'Task open'], today: ['Habit h'] };
      const s = launch();
      expect(s.backlog().map((i) => i.name)).toEqual(reference.backlog);
      expect(s.today().map((e) => s.getItem(e.itemId)?.name)).toEqual(reference.today);
      const saved = journal();
      expect(saved.items.map((i) => i.id)).toEqual(['h', 'open', 'yday']);
      expect(saved.entries.some((e) => e.date < ago(365))).toBeFalse();
      expect(saved.entries.length).toBe(4); // h(364), yday(1), h(1), h(today créée)
    });

    it('Backlog identique avant et après la purge, calculé par la règle AD-3 sur le journal non purgé (E03-REQ-40)', () => {
      const items = [task('done'), habit('h', [3]), task('open'), task('recent'), task('mix'), task('gone', { deletedAt: msAgo(500) })];
      const entries = [
        entry(ago(500), 'done', { done: true }),
        entry(ago(500), 'open'),
        entry(ago(30), 'recent', { done: true }),
        entry(ago(400), 'mix', { done: true }),
        entry(ago(200), 'mix', { done: true }),
      ];
      const d = data(items, entries);
      // Règle AD-3 sur le journal complet, sans purge.
      const expected = d.items
        .filter((i) => i.deletedAt === undefined)
        .filter((i) => i.type === 'habit' || !d.entries.some((e) => e.itemId === i.id && e.done && e.deletedAt === undefined && e.date < TODAY))
        .map((i) => i.id);
      seed(d);
      const s = launch();
      expect(s.backlog().map((i) => i.id)).toEqual(expected);
      expect(expected).toEqual(['h', 'open']);
      expect(journal().items.map((i) => i.id)).toEqual(['h', 'open', 'recent', 'mix']); // done et gone purgées
    });

    it('ne réécrit rien quand il n\'y a rien à purger : texte identique après relance (idempotence)', () => {
      seed(data([task('a'), habit('h', [1])], [entry(ago(364), 'a')]));
      launch();
      const first = localStorage.getItem(V2_KEY)!;
      for (let i = 0; i < 20; i++) {
        launch();
      }
      expect(localStorage.getItem(V2_KEY)).toBe(first);
    });

    it('ne touche jamais à daybyday.state (V1)', () => {
      const v1 = JSON.stringify({ backlog: [], today: [], currentDayKey: '2020-01-01' });
      localStorage.setItem(V1_KEY, v1);
      seed(data([task('a')], [entry(ago(500), 'a', { done: true }), entry(ago(1), 'a')]));
      launch();
      expect(localStorage.getItem(V1_KEY)).toBe(v1);
    });

    it('garde-fou : saute la purge si le journal est inactif depuis plus d\'un mois (horloge en avance), la reprend à la première action de l\'utilisateur', () => {
      const last = shiftDateKey(TODAY, -IDLE_GUARD_DAYS - 1);
      seed(data([habit('h', [0, 1, 2, 3, 4, 5, 6])], [entry(ago(500), 'h'), entry(last, 'h')]));
      const before = localStorage.getItem(V2_KEY);
      const s = launch();
      const afterFirst = journal();
      expect(afterFirst.entries.some((e) => e.date === ago(500))).toBeTrue(); // rien perdu à cette ouverture
      expect(afterFirst.entries.some((e) => e.date === TODAY)).toBeTrue(); // l'habitude du jour est créée
      expect(localStorage.getItem(V2_KEY)).not.toBe(before);
      launch();
      expect(journal().entries.some((e) => e.date === ago(500))).toBeTrue(); // ouvrir ne suffit pas : l'entrée automatique n'est pas une activité
      s.toggleDone('h'); // première action de l'utilisateur
      launch();
      expect(journal().entries.some((e) => e.date === ago(500))).toBeFalse(); // la purge reprend
    });

    it('purge aussi quand l\'app reste ouverte à travers un changement de jour (refreshDay)', () => {
      seed(data([habit('h', [0, 1, 2, 3, 4, 5, 6])], [entry(ago(365), 'h'), entry(ago(1), 'h')]));
      const s = launch();
      expect(journal().entries.some((e) => e.date === ago(365))).toBeTrue(); // 365 jours : gardée
      now += 86_400_000;
      s.refreshDay();
      expect(journal().entries.some((e) => e.date === ago(365))).toBeFalse(); // J−366 aujourd'hui : purgée
      expect(journal().entries.some((e) => e.date === ago(1))).toBeTrue();
    });
  });
});
