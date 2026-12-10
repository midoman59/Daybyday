import { TestBed } from '@angular/core/testing';
import { DayByDayStoreService } from './day-by-day-store.service';
import { DAYBYDAY_CLOCK } from './clock';
import { DEVICE_KEY, V1_KEY, V2_CORRUPT_KEY, V2_KEY } from './journal-storage';
import { DayEntry, JournalData } from '../models/item.model';

const T0 = Date.parse('2026-12-10T10:00:00Z'); // jeudi 10 décembre à Paris (11 h)
const DAY = '2026-12-10';
const THURSDAY = 4;

describe('DayByDayStoreService', () => {
  let now: number;

  /** Lance l'app : un injecteur neuf lit le stockage comme un démarrage à froid. */
  function launch(): DayByDayStoreService {
    TestBed.resetTestingModule();
    TestBed.configureTestingModule({ providers: [{ provide: DAYBYDAY_CLOCK, useValue: { now: () => now } }] });
    return TestBed.inject(DayByDayStoreService);
  }
  const journal = (): JournalData => JSON.parse(localStorage.getItem(V2_KEY)!);
  const names = (s: DayByDayStoreService) => s.today().map((e) => s.getItem(e.itemId)?.name);
  const entry = (itemId: string, date = DAY): DayEntry | undefined => journal().entries.find((e) => e.date === date && e.itemId === itemId);

  const V1 = JSON.stringify({
    backlog: [
      { id: 't1', type: 'task', name: 'Appeler', createdAt: '2026-11-01T08:00:00.000Z' },
      { id: 'h1', type: 'habit', name: 'Sport', daysOfWeek: [1, 4], createdAt: '2026-11-02T08:00:00.000Z' },
      { id: 't2', type: 'task', name: 'Pain', createdAt: '2026-11-03T08:00:00.000Z' },
    ],
    today: [{ itemId: 'h1', done: false }, { itemId: 't2', done: true }],
    currentDayKey: DAY,
  });

  beforeEach(() => {
    localStorage.clear();
    now = T0;
  });
  afterEach(() => localStorage.clear());

  it('démarre vide sans rien écrire (premier lancement)', () => {
    const s = launch();
    expect(s.backlog()).toEqual([]);
    expect(s.today()).toEqual([]);
    expect(localStorage.getItem(V2_KEY)).toBeNull();
    expect(localStorage.getItem(DEVICE_KEY)).toBeTruthy(); // E03-REQ-05
  });

  it('crée un deviceId, le garde au relancement et l\'écrit sur chaque enregistrement (E03-REQ-05)', () => {
    const s = launch();
    s.addNewTaskToToday('A');
    const device = localStorage.getItem(DEVICE_KEY)!;
    expect(journal().items[0].deviceId).toBe(device);
    expect(entry(journal().items[0].id)!.deviceId).toBe(device);
    launch().addNewTaskToToday('B');
    expect(localStorage.getItem(DEVICE_KEY)).toBe(device);
    expect(journal().items.every((i) => i.deviceId === device)).toBeTrue();
  });

  it('retrouve une entrée par (date, itemId) avec tous ses champs (E03-REQ-01, 02)', () => {
    const s = launch();
    const task = s.addNewTaskToToday('A');
    void task;
    const item = journal().items[0];
    expect(item).toEqual(jasmine.objectContaining({ name: 'A', updatedAt: T0, createdAt: new Date(T0).toISOString() }));
    expect(entry(item.id)).toEqual(
      jasmine.objectContaining({ date: DAY, itemId: item.id, done: false, added: true, addedAt: T0, updatedAt: T0, deviceId: item.deviceId }),
    );
  });

  describe('migration V1', () => {
    it('reprend éléments et Today dans le même ordre, sans toucher à daybyday.state (E03-REQ-06 à 10)', () => {
      localStorage.setItem(V1_KEY, V1);
      const s = launch();
      expect(s.backlog().map((i) => i.name)).toEqual(['Appeler', 'Sport', 'Pain']);
      expect(s.today()).toEqual([{ itemId: 'h1', done: false }, { itemId: 't2', done: true }]);
      expect(journal().items.map((i) => i.updatedAt)).toEqual(['2026-11-01', '2026-11-02', '2026-11-03'].map((d) => Date.parse(`${d}T08:00:00.000Z`)));

      s.toggleDone('h1');
      s.addToToday('t1');
      s.removeFromToday('t2');
      s.deleteItem('t2');
      s.addHabit('Yoga', [0]);
      expect(localStorage.getItem(V1_KEY)).toBe(V1);
    });

    it('ignore daybyday.state quand des données V2 existent (E03-REQ-11)', () => {
      const first = launch();
      first.addNewTaskToToday('V2 seulement');
      localStorage.setItem(V1_KEY, V1);
      const before = localStorage.getItem(V2_KEY);
      const s = launch();
      expect(s.backlog().map((i) => i.name)).toEqual(['V2 seulement']);
      expect(localStorage.getItem(V2_KEY)).toBe(before);
    });

    it('ne migre qu\'une fois : un second lancement donne les mêmes octets V2 (idempotence)', () => {
      localStorage.setItem(V1_KEY, V1);
      launch();
      const afterFirst = localStorage.getItem(V2_KEY);
      for (let i = 0; i < 20; i++) {
        launch();
      }
      expect(localStorage.getItem(V2_KEY)).toBe(afterFirst);
    });

    it('démarre avec un journal vide sur un V1 illisible et le laisse intact (E03-REQ-12)', () => {
      for (const bad of ['{oups', 'null', '[]', '']) {
        localStorage.clear();
        localStorage.setItem(V1_KEY, bad);
        let s!: DayByDayStoreService;
        expect(() => (s = launch())).not.toThrow();
        expect(s.backlog()).toEqual([]);
        expect(s.today()).toEqual([]);
        expect(localStorage.getItem(V1_KEY)).toBe(bad);
        s.addTask('Nouveau');
        expect(localStorage.getItem(V1_KEY)).toBe(bad);
      }
    });

    it('migre un V1 aux champs absents (E03-REQ-06)', () => {
      localStorage.setItem(V1_KEY, JSON.stringify({ backlog: [{ id: 'a', type: 'task', name: 'Seul', createdAt: '2026-11-01T00:00:00.000Z' }] }));
      const s = launch();
      expect(s.backlog().map((i) => i.name)).toEqual(['Seul']);
      expect(s.today()).toEqual([]);
    });

    it('laisse le V1 intact et réessaie au lancement suivant quand l\'écriture est refusée (E03-REQ-13)', () => {
      localStorage.setItem(V1_KEY, V1);
      const original = Storage.prototype.setItem;
      spyOn(Storage.prototype, 'setItem').and.callFake(function (this: Storage, key: string, value: string) {
        if (key === V2_KEY) {
          throw new DOMException('quota', 'QuotaExceededError');
        }
        return original.call(this, key, value);
      });
      let s!: DayByDayStoreService;
      expect(() => (s = launch())).not.toThrow();
      expect(s.backlog().length).toBe(3); // utilisable en mémoire
      expect(localStorage.getItem(V2_KEY)).toBeNull();
      expect(localStorage.getItem(V1_KEY)).toBe(V1);
      expect(() => s.toggleDone('h1')).not.toThrow();
      (Storage.prototype.setItem as jasmine.Spy).and.callFake(original);
      const relaunched = launch();
      expect(relaunched.backlog().map((i) => i.name)).toEqual(['Appeler', 'Sport', 'Pain']);
      expect(relaunched.today()).toEqual([{ itemId: 'h1', done: false }, { itemId: 't2', done: true }]); // état V1, sans l'action perdue
      expect(localStorage.getItem(V2_KEY)).not.toBeNull();
      expect(localStorage.getItem(V1_KEY)).toBe(V1);
    });

    it('garde une copie d\'un V2 illisible avant de le remplacer, puis reprend le V1', () => {
      localStorage.setItem(V1_KEY, V1);
      localStorage.setItem(V2_KEY, '{cassé');
      const s = launch();
      expect(localStorage.getItem(V2_CORRUPT_KEY)).toBe('{cassé');
      expect(s.backlog().length).toBe(3);
      expect(journal().version).toBe(2);
    });

    it('un V2 illisible sans V1 est sauvegardé avant la première action', () => {
      localStorage.setItem(V2_KEY, 'n\'importe quoi');
      launch().addTask('X');
      expect(localStorage.getItem(V2_CORRUPT_KEY)).toBe('n\'importe quoi');
    });
  });

  describe('hors-ligne', () => {
    it('n\'émet aucune requête réseau (E03-REQ-04, INV-3)', () => {
      const fetchSpy = spyOn(window, 'fetch').and.callThrough();
      const xhrSpy = spyOn(XMLHttpRequest.prototype, 'open').and.callThrough();
      localStorage.setItem(V1_KEY, V1);
      const s = launch();
      const t = s.addTask('X');
      s.addToToday(t.id);
      s.toggleDone(t.id);
      s.removeFromToday(t.id);
      s.deleteItem(t.id);
      expect(fetchSpy).not.toHaveBeenCalled();
      expect(xhrSpy).not.toHaveBeenCalled();
    });
  });

  describe('Today', () => {
    it('met les habitudes automatiques d\'abord, puis les ajouts dans l\'ordre d\'ajout, coches comprises (E03-REQ-15, 16)', () => {
      const s = launch();
      const a = s.addHabit('A', [THURSDAY]);
      const b = s.addHabit('B', [THURSDAY]);
      // Habitudes « créées automatiquement » : la story 3.2 les créera ; ici on pose les entrées comme elle le fera.
      const doc = journal();
      doc.entries = doc.entries.map((e) => ({ ...e, added: false, addedAt: 0 }));
      localStorage.setItem(V2_KEY, JSON.stringify(doc));
      const s2 = launch();
      now += 1000;
      const x = s2.addTask('X');
      s2.addToToday(x.id);
      now += 1000;
      const y = s2.addTask('Y');
      s2.addToToday(y.id);
      expect(names(s2)).toEqual(['A', 'B', 'X', 'Y']);
      s2.toggleDone(x.id);
      expect(names(s2)).toEqual(['A', 'B', 'X', 'Y']);
      s2.toggleDone(a.id);
      expect(names(s2)).toEqual(['A', 'B', 'X', 'Y']);
      s2.toggleDone(x.id);
      s2.toggleDone(a.id);
      expect(names(s2)).toEqual(['A', 'B', 'X', 'Y']);
      expect(b.id).toBeTruthy();
    });

    it('garde l\'ordre d\'ajout même quand plusieurs ajouts tombent dans la même milliseconde ou quand l\'horloge recule', () => {
      const s = launch();
      ['a', 'b', 'c'].forEach((n) => s.addNewTaskToToday(n));
      now -= 60_000;
      s.addNewTaskToToday('d');
      expect(names(s)).toEqual(['a', 'b', 'c', 'd']);
    });

    it('ajoute en fin de Today sans doublon, non coché (E03-REQ-17, 18)', () => {
      const s = launch();
      s.addNewTaskToToday('A');
      const z = s.addTask('Z');
      s.addToToday(z.id);
      s.addToToday(z.id);
      expect(names(s)).toEqual(['A', 'Z']);
      expect(s.today()[1].done).toBeFalse();
      expect(journal().entries.filter((e) => e.itemId === z.id).length).toBe(1);
    });

    it('relève la même entrée quand on retire puis rajoute une ligne (E03-REQ-17)', () => {
      const s = launch();
      const z = s.addTask('Z');
      s.addToToday(z.id);
      s.toggleDone(z.id);
      s.removeFromToday(z.id);
      expect(entry(z.id)!.deletedAt).toBeDefined();
      now += 500;
      s.addToToday(z.id);
      const e = entry(z.id)!;
      expect(e.deletedAt).toBeUndefined();
      expect(e.done).toBeFalse();
      expect(e.updatedAt).toBe(now);
      expect(journal().entries.filter((x) => x.itemId === z.id).length).toBe(1);
      expect(s.today()).toEqual([{ itemId: z.id, done: false }]);
    });

    it('inverse done et met à jour updatedAt et deviceId à chaque coche (E03-REQ-19)', () => {
      const s = launch();
      const z = s.addTask('Z');
      s.addToToday(z.id);
      const device = localStorage.getItem(DEVICE_KEY);
      const stamps: number[] = [];
      for (const expected of [true, false, true]) {
        now += 1000;
        s.toggleDone(z.id);
        expect(entry(z.id)!.done).toBe(expected);
        expect(entry(z.id)!.deviceId).toBe(device!);
        stamps.push(entry(z.id)!.updatedAt);
      }
      expect(stamps).toEqual([T0 + 1000, T0 + 2000, T0 + 3000]);
    });

    it('marque l\'entrée supprimée et garde l\'élément au Backlog quand on retire une ligne (E03-REQ-20)', () => {
      const s = launch();
      const z = s.addTask('Z');
      s.addToToday(z.id);
      s.removeFromToday(z.id);
      expect(s.today()).toEqual([]);
      expect(s.backlog().map((i) => i.name)).toEqual(['Z']);
      expect(entry(z.id)!.deletedAt).toBeDefined();
    });

    it('ne montre que les entrées de la date du jour à Paris, aucune d\'un autre jour (E03-REQ-14, INV-1)', () => {
      const s = launch();
      const z = s.addTask('Z');
      s.addToToday(z.id);
      now = Date.parse('2026-12-10T22:59:00Z'); // 23 h 59 à Paris : toujours le 10
      s.toggleDone(z.id);
      expect(s.today().length).toBe(1);
      now = Date.parse('2026-12-10T23:00:00Z'); // minuit à Paris : le 11
      s.addTask('Autre'); // toute action recalcule le jour
      expect(s.today()).toEqual([]);
      expect(entry(z.id, DAY)).toBeDefined(); // l'entrée d'hier reste
    });
  });

  describe('Suppression, création et édition', () => {
    it('supprime l\'élément et l\'entrée d\'aujourd\'hui, garde celle d\'hier (E03-REQ-21, 22)', () => {
      const s = launch();
      const z = s.addTask('Z');
      s.addToToday(z.id);
      const doc = journal();
      const yesterday: DayEntry = { date: '2026-12-09', itemId: z.id, done: true, added: true, addedAt: 1, updatedAt: 1, deviceId: 'd' };
      localStorage.setItem(V2_KEY, JSON.stringify({ ...doc, entries: [...doc.entries, yesterday] }));
      const s2 = launch();
      s2.deleteItem(z.id);
      expect(s2.backlog()).toEqual([]);
      expect(s2.today()).toEqual([]);
      expect(s2.getItem(z.id)).toBeUndefined();
      expect(journal().items[0].deletedAt).toBeDefined();
      expect(entry(z.id)!.deletedAt).toBeDefined();
      expect(entry(z.id, '2026-12-09')).toEqual(yesterday);
    });

    it('crée Task et Habit selon le jour (E03-REQ-23)', () => {
      const s = launch();
      s.addNewTaskToToday('Task today');
      const doneToday = s.addHabit('Habit du jour', [THURSDAY]);
      const other = s.addHabit('Habit autre jour', [1]);
      const plain = s.addTask('Task backlog');
      expect(s.backlog().map((i) => i.name)).toEqual(['Task today', 'Habit du jour', 'Habit autre jour', 'Task backlog']);
      expect(names(s)).toEqual(['Task today', 'Habit du jour']);
      expect([doneToday.id, other.id, plain.id].every((id) => s.getItem(id))).toBeTrue();
    });

    it('ajoute ou retire l\'entrée d\'aujourd\'hui quand les jours d\'une habitude changent (E03-REQ-24)', () => {
      const s = launch();
      const h = s.addHabit('Sport', [THURSDAY, 1]);
      expect(names(s)).toEqual(['Sport']);
      s.updateHabit(h.id, 'Sport', [1]);
      expect(s.today()).toEqual([]);
      expect(entry(h.id)!.deletedAt).toBeDefined();
      s.updateHabit(h.id, 'Sport', [1, THURSDAY]);
      expect(names(s)).toEqual(['Sport']);
      expect(entry(h.id)!.deletedAt).toBeUndefined();
      expect(s.getItem(h.id)).toEqual(jasmine.objectContaining({ daysOfWeek: [1, 4] }));
    });

    it('renomme une Task et date la modification', () => {
      const s = launch();
      const t = s.addTask('Avant');
      now += 10;
      s.updateTaskName(t.id, '  Après ');
      expect(s.getItem(t.id)).toEqual(jasmine.objectContaining({ name: 'Après', updatedAt: T0 + 10, createdAt: new Date(T0).toISOString() }));
    });

    it('garde le Backlog dans l\'ordre de création, sans tri (E03-REQ-25)', () => {
      const s = launch();
      ['C', 'A', 'B'].forEach((n, i) => {
        now += i;
        s.addTask(n);
      });
      expect(s.backlog().map((i) => i.name)).toEqual(['C', 'A', 'B']);
      expect(launch().backlog().map((i) => i.name)).toEqual(['C', 'A', 'B']);
    });

    it('ignore les actions sur un élément inconnu ou supprimé', () => {
      const s = launch();
      s.addToToday('inconnu');
      s.toggleDone('inconnu');
      s.removeFromToday('inconnu');
      s.deleteItem('inconnu');
      s.updateTaskName('inconnu', 'x');
      s.updateHabit('inconnu', 'x', [1]);
      expect(localStorage.getItem(V2_KEY)).toBeNull();
      const t = s.addTask('T');
      s.deleteItem(t.id);
      s.addToToday(t.id);
      expect(s.today()).toEqual([]);
    });
  });

  describe('deux onglets', () => {
    it('relit le journal écrit par l\'autre onglet avant d\'écrire (pas d\'écrasement par un instantané périmé)', () => {
      const tabA = launch();
      tabA.addTask('A1');
      const raw = localStorage.getItem(V2_KEY)!;
      // L'onglet B (un autre injecteur) ajoute une tâche pendant que A reste ouvert.
      const doc: JournalData = JSON.parse(raw);
      doc.items.push({ id: 'b1', type: 'task', name: 'B1', createdAt: new Date(T0).toISOString(), updatedAt: T0, deviceId: 'tab-b' });
      localStorage.setItem(V2_KEY, JSON.stringify(doc));
      tabA.addTask('A2');
      expect(journal().items.map((i) => i.name)).toEqual(['A1', 'B1', 'A2']);
    });

    it('prend le V2 créé par l\'autre onglet pendant la migration', () => {
      localStorage.setItem(V1_KEY, V1);
      const original = Storage.prototype.getItem;
      let reads = 0;
      spyOn(Storage.prototype, 'getItem').and.callFake(function (this: Storage, key: string) {
        if (key === V2_KEY && ++reads === 2) {
          // 1re lecture : absent ; 2e (juste avant d'écrire) : l'autre onglet vient d'écrire.
          return JSON.stringify({ version: 2, items: [], entries: [] });
        }
        return original.call(this, key);
      });
      const s = launch();
      expect(s.backlog()).toEqual([]);
      expect(localStorage.getItem(V2_KEY)).toBeNull(); // rien écrasé
    });
  });
});
