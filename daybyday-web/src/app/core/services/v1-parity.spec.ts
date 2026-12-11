import { TestBed } from '@angular/core/testing';
import { DayByDayStoreService } from './day-by-day-store.service';
import { DAYBYDAY_CLOCK } from './clock';
import { V2_KEY } from './journal-storage';
import { shiftDateKey, startOfParisDay, weekdayOfDateKey } from './paris-date';

// Story 3.3, E03-REQ-41 : parité avec l'algorithme V1 sur des scénarios aléatoires déterministes de 400 jours.

/** Générateur déterministe (mulberry32) : une graine, une suite. */
function prng(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// --- Copie de l'algorithme V1 (day-by-day-store.service.ts à 85df112), sur des noms uniques tenant lieu d'identifiants ---
interface V1Item { id: string; type: 'task' | 'habit'; daysOfWeek: number[] }
interface V1State { backlog: V1Item[]; today: { itemId: string; done: boolean }[]; currentDayKey: string }

class V1Reference {
  state: V1State = { backlog: [], today: [], currentDayKey: '' };
  /** `rolloverIfNeeded` de la V1, avec la date et le jour de la semaine passés en paramètres. */
  rollover(nowKey: string, weekday: number): void {
    if (this.state.currentDayKey === nowKey) {
      return;
    }
    const doneTaskIds = new Set(this.state.today.filter((e) => e.done).map((e) => e.itemId));
    const survivors = this.state.backlog.filter((item) => !(item.type === 'task' && doneTaskIds.has(item.id)));
    const freshToday = survivors.filter((i) => i.type === 'habit' && i.daysOfWeek.includes(weekday)).map((h) => ({ itemId: h.id, done: false }));
    this.state = { backlog: survivors, today: freshToday, currentDayKey: nowKey };
  }
  addTask(id: string) { this.state.backlog = [...this.state.backlog, { id, type: 'task', daysOfWeek: [] }]; }
  addHabit(id: string, days: number[], weekday: number) {
    this.state.backlog = [...this.state.backlog, { id, type: 'habit', daysOfWeek: [...days].sort((a, b) => a - b) }];
    if (days.includes(weekday)) {
      this.addToToday(id);
    }
  }
  addToToday(id: string) {
    if (!this.state.today.some((e) => e.itemId === id)) {
      this.state.today = [...this.state.today, { itemId: id, done: false }];
    }
  }
  removeFromToday(id: string) { this.state.today = this.state.today.filter((e) => e.itemId !== id); }
  toggleDone(id: string) { this.state.today = this.state.today.map((e) => (e.itemId === id ? { ...e, done: !e.done } : e)); }
  deleteItem(id: string) {
    this.state.backlog = this.state.backlog.filter((i) => i.id !== id);
    this.state.today = this.state.today.filter((e) => e.itemId !== id);
  }
  updateHabit(id: string, days: number[], weekday: number) {
    const sorted = [...days].sort((a, b) => a - b);
    this.state.backlog = this.state.backlog.map((i) => (i.id === id && i.type === 'habit' ? { ...i, daysOfWeek: sorted } : i));
    if (!sorted.includes(weekday)) {
      this.removeFromToday(id);
    } else if (!this.state.today.some((e) => e.itemId === id)) {
      this.addToToday(id);
    }
  }
}

const START = '2026-01-05'; // lundi
const DAYS = 400;
const SCENARIOS = 200;
const PER_BATCH = 10;

describe('Parité avec l\'algorithme V1 sur 200 scénarios de 400 jours (story 3.3, E03-REQ-41)', () => {
  let now = 0;

  function launch(): DayByDayStoreService {
    TestBed.resetTestingModule();
    TestBed.configureTestingModule({ providers: [{ provide: DAYBYDAY_CLOCK, useValue: { now: () => now } }] });
    return TestBed.inject(DayByDayStoreService);
  }

  /** Joue un scénario ; renvoie le premier écart décrit, ou `null`. */
  function play(seed: number): string | null {
    const rnd = prng(seed);
    const int = (n: number) => Math.floor(rnd() * n);
    const pick = <T>(list: T[]): T | undefined => (list.length ? list[int(list.length)] : undefined);
    localStorage.clear();
    now = startOfParisDay(START) + 9 * 3_600_000;
    let store = launch();
    const v1 = new V1Reference();
    const ids = new Map<string, string>(); // nom unique -> identifiant V2
    let counter = 0;
    const days = () => {
      const set = new Set<number>();
      const n = 1 + int(4);
      while (set.size < n) {
        set.add(int(7));
      }
      return [...set];
    };
    const view = (s: DayByDayStoreService) => ({
      backlog: s.backlog().map((i) => i.name),
      today: s.today().map((e) => `${s.getItem(e.itemId)?.name}:${e.done ? 1 : 0}`),
    });
    const refView = () => ({ backlog: v1.state.backlog.map((i) => i.id), today: v1.state.today.map((e) => `${e.itemId}:${e.done ? 1 : 0}`) });
    const diff = (label: string): string | null => {
      const a = JSON.stringify(view(store));
      const b = JSON.stringify(refView());
      return a === b ? null : `graine ${seed}, ${label} : V2 ${a} / V1 ${b}`;
    };

    let dayIndex = 0;
    let key = START;
    // Une graine sur dix contient une longue absence (au-delà du garde-fou d'un mois) pour traverser aussi ce chemin.
    const longGapAt = seed % 10 === 0 ? 150 + int(100) : -1;
    while (dayIndex < DAYS) {
      key = shiftDateKey(START, dayIndex);
      const weekday = weekdayOfDateKey(key);
      const missed = rnd() < 0.1 && dayIndex > 0;
      if (!missed) {
        now = startOfParisDay(key) + (8 + int(12)) * 3_600_000;
        // ouverture : relancement complet parfois, retour au premier plan sinon
        if (rnd() < 0.05) {
          store = launch();
        } else {
          store.refreshDay();
        }
        v1.rollover(key, weekday);
        const open = diff(`ouverture ${key}`);
        if (open) {
          return open;
        }
        for (let a = int(4); a > 0; a--) {
          const live = store.backlog();
          const todayRows = store.today();
          const roll = rnd();
          const name = `n${counter++}`;
          if (roll < 0.17) {
            ids.set(name, store.addTask(name).id);
            v1.addTask(name);
          } else if (roll < 0.27) {
            const d = days();
            ids.set(name, store.addHabit(name, d).id);
            v1.addHabit(name, d, weekday);
          } else if (roll < 0.4) {
            store.addNewTaskToToday(name);
            const added = store.backlog().find((i) => i.name === name)!;
            ids.set(name, added.id);
            v1.addTask(name);
            v1.addToToday(name);
          } else if (roll < 0.58) {
            const item = pick(live);
            if (item) {
              store.addToToday(item.id);
              v1.addToToday(item.name);
            }
          } else if (roll < 0.68) {
            const row = pick(todayRows);
            if (row) {
              store.removeFromToday(row.itemId);
              v1.removeFromToday(store.getItem(row.itemId)?.name ?? '');
            }
          } else if (roll < 0.9) {
            const row = pick(todayRows);
            if (row) {
              const rowName = store.getItem(row.itemId)!.name;
              store.toggleDone(row.itemId);
              v1.toggleDone(rowName);
            }
          } else if (roll < 0.95) {
            const item = pick(live);
            if (item) {
              store.deleteItem(item.id);
              v1.deleteItem(item.name);
            }
          } else {
            const habits = live.filter((i) => i.type === 'habit');
            const item = pick(habits);
            if (item && item.type === 'habit') {
              const d = days();
              store.updateHabit(item.id, item.name, d);
              v1.updateHabit(item.name, d, weekday);
            }
          }
          const step = diff(`${key} action ${a}`);
          if (step) {
            return step;
          }
        }
      }
      dayIndex += dayIndex === longGapAt ? 35 : 1;
    }
    // Fin de scénario : le journal relu à froid donne la même chose, et rien n'a plus d'un an (hors garde-fou).
    store = launch();
    const finalDiff = diff('relance finale');
    if (finalDiff) {
      return finalDiff;
    }
    return null;
  }

  // Stockage en mémoire : le vrai localStorage (lecture/écriture de centaines de Ko, des dizaines de milliers de fois) rend la boucle
  // lente. Remplacement direct plutôt que spyOn : un espion garderait les arguments de chaque appel (des gigaoctets de textes).
  const real = { getItem: Storage.prototype.getItem, setItem: Storage.prototype.setItem, removeItem: Storage.prototype.removeItem, clear: Storage.prototype.clear };
  beforeEach(() => {
    const memory = new Map<string, string>();
    Storage.prototype.getItem = (k: string) => memory.get(k) ?? null;
    Storage.prototype.setItem = (k: string, v: string) => void memory.set(k, String(v));
    Storage.prototype.removeItem = (k: string) => void memory.delete(k);
    Storage.prototype.clear = () => memory.clear();
  });
  afterEach(() => Object.assign(Storage.prototype, real));

  it('la copie de la V1 reproduit son comportement (une Task cochée sort au changement de jour, une Habit reste)', () => {
    const v = new V1Reference();
    v.rollover('2026-01-05', 1);
    v.addTask('t');
    v.addHabit('h', [1, 2], 1);
    v.toggleDone('t');
    v.addToToday('t');
    v.toggleDone('t');
    v.toggleDone('h');
    v.rollover('2026-01-06', 2);
    expect(v.state.backlog.map((i) => i.id)).toEqual(['h']);
    expect(v.state.today).toEqual([{ itemId: 'h', done: false }]);
  });

  for (let batch = 0; batch < SCENARIOS / PER_BATCH; batch++) {
    const first = 1 + batch * PER_BATCH;
    it(`scénarios ${first} à ${first + PER_BATCH - 1} : Today et Backlog égaux à ceux de la V1, jour après jour`, () => {
      const started = performance.now();
      for (let seed = first; seed < first + PER_BATCH; seed++) {
        expect(play(seed)).toBeNull();
      }
      console.log(`[parité] scénarios ${first}-${first + PER_BATCH - 1} : ${Math.round(performance.now() - started)} ms`);
    });
  }

  it('un scénario sur 400 jours finit avec un journal purgé de plus d\'un an et le même Backlog', () => {
    expect(play(7)).toBeNull();
    const saved = JSON.parse(localStorage.getItem(V2_KEY)!);
    const oldest = saved.entries.reduce((min: string, e: { date: string }) => (e.date < min ? e.date : min), '9999');
    const last = shiftDateKey(START, DAYS - 1);
    expect(oldest >= shiftDateKey(last, -366)).toBeTrue();
  });
});
