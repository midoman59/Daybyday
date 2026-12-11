import { TestBed } from '@angular/core/testing';
import { DayByDayStoreService } from './day-by-day-store.service';
import { DAYBYDAY_CLOCK } from './clock';
import { V1_KEY, V2_KEY } from './journal-storage';
import { nextDateKey, startOfParisDay, weekdayOfDateKey } from './paris-date';
import { FIXTURE_DAY, realisticV1State } from './v1-realistic.fixture';

// Story 3.3, E03-REQ-42 : migration d'une fixture V1 SYNTHÉTIQUE réaliste (la copie réelle du créateur reste à faire par lui :
// voir « À faire par le créateur » dans le plan de la story).
describe('Migration d\'un état V1 synthétique réaliste (story 3.3, E03-REQ-42)', () => {
  let now: number;
  function launch(): DayByDayStoreService {
    TestBed.resetTestingModule();
    TestBed.configureTestingModule({ providers: [{ provide: DAYBYDAY_CLOCK, useValue: { now: () => now } }] });
    return TestBed.inject(DayByDayStoreService);
  }
  const { state, raw } = realisticV1State();
  const nameOf = (id: string) => state.backlog.find((i) => i.id === id)!.name;

  beforeEach(() => {
    localStorage.clear();
    localStorage.setItem(V1_KEY, raw);
    now = startOfParisDay(FIXTURE_DAY) + 10 * 3_600_000;
  });
  afterEach(() => localStorage.clear());

  it('la fixture est réaliste : une cinquantaine d\'éléments, deux noms identiques, accents et emoji', () => {
    expect(state.backlog.length).toBeGreaterThanOrEqual(40);
    expect(state.backlog.filter((i) => i.name === 'Acheter du pain').length).toBe(2);
    expect(raw).toContain('🎁');
    expect(raw).toContain('Léa');
    expect(state.today.some((e) => e.done)).toBeTrue();
    expect(state.today.some((e) => !e.done)).toBeTrue();
  });

  it('affiche tous les éléments du Backlog et le Today de la V1, même ordre, mêmes cases', () => {
    const s = launch();
    expect(s.backlog().map((i) => i.id)).toEqual(state.backlog.map((i) => i.id));
    expect(s.backlog().map((i) => i.name)).toEqual(state.backlog.map((i) => i.name));
    expect(s.today()).toEqual(state.today.map((e) => ({ itemId: e.itemId, done: e.done })));
    expect(s.today().length).toBe(state.today.length);
  });

  it('le lendemain : Today = habitudes du jour, Backlog = V1 moins les Tasks cochées (algorithme V1)', () => {
    launch();
    now = startOfParisDay(nextDateKey(FIXTURE_DAY)) + 9 * 3_600_000;
    const s = launch();
    const doneTasks = new Set(state.today.filter((e) => e.done).map((e) => e.itemId));
    const expectedBacklog = state.backlog.filter((i) => !(i.type === 'task' && doneTasks.has(i.id)));
    const weekday = weekdayOfDateKey(nextDateKey(FIXTURE_DAY));
    const expectedToday = expectedBacklog.filter((i) => i.type === 'habit' && !!i.daysOfWeek?.includes(weekday)).map((h) => h.id);
    expect(s.backlog().map((i) => i.id)).toEqual(expectedBacklog.map((i) => i.id));
    expect(s.today().map((e) => e.itemId)).toEqual(expectedToday);
    expect(s.today().every((e) => !e.done)).toBeTrue();
  });

  it('daybyday.state reste identique octet pour octet après ouverture, jour suivant, actions et purge', () => {
    let s = launch();
    s.toggleDone(state.today[0].itemId);
    s.addNewTaskToToday('Écrire à Marie');
    now += 40 * 86_400_000; // plus d'un mois plus tard : garde-fou, puis reprise
    s = launch();
    now += 86_400_000;
    s = launch();
    now += 400 * 86_400_000;
    launch();
    launch();
    expect(localStorage.getItem(V1_KEY)).toBe(raw);
  });

  it('rouvert plusieurs fois le même jour : journal identique octet pour octet, Today inchangé', () => {
    launch();
    const first = localStorage.getItem(V2_KEY)!;
    for (let i = 0; i < 20; i++) {
      launch();
    }
    expect(localStorage.getItem(V2_KEY)).toBe(first);
    expect(launch().today().map((e) => nameOf(e.itemId))).toEqual(state.today.map((e) => nameOf(e.itemId)));
  });

  it('un an et demi sans interruption : le Backlog reste celui de la V1 (rien de perdu, la purge ne se voit pas)', () => {
    let s = launch();
    const doneTasks = new Set(state.today.filter((e) => e.done).map((e) => e.itemId));
    const expected = state.backlog.filter((i) => !(i.type === 'task' && doneTasks.has(i.id))).map((i) => i.id);
    for (let d = 1; d <= 540; d++) {
      now = startOfParisDay(FIXTURE_DAY) + d * 86_400_000 + 9 * 3_600_000;
      s.refreshDay();
    }
    expect(s.backlog().map((i) => i.id)).toEqual(expected);
    s = launch();
    expect(s.backlog().map((i) => i.id)).toEqual(expected);
  });
});
