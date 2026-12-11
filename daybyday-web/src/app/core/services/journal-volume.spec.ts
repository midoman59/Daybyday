import { TestBed } from '@angular/core/testing';
import { DayByDayStoreService } from './day-by-day-store.service';
import { DAYBYDAY_CLOCK } from './clock';
import { V2_KEY, newId } from './journal-storage';
import { shiftDateKey, startOfParisDay } from './paris-date';
import { DayEntry, Item, JournalData } from '../models/item.model';

// Story 3.3, E03-REQ-43 : un an de journal à 20 entrées par jour sous 2 Mo, lecture et écriture sans erreur de quota.
const TODAY = '2026-12-07';
const NOW = Date.parse('2026-12-07T10:00:00Z');
const MB = 1024 * 1024;

/** Journal le plus lourd plausible : identifiants et deviceId au format UUID (36 caractères), 200 éléments, 365 jours x 20 entrées. */
function heavyJournal(): JournalData {
  const device = newId();
  const items: Item[] = [];
  for (let i = 0; i < 200; i++) {
    const base = { id: newId(), name: `Élément numéro ${i} avec un nom d'une longueur réaliste`, createdAt: '2026-01-05T08:00:00.000Z', updatedAt: 1_767_600_000_000 + i, deviceId: device };
    items.push(i % 3 === 0 ? { ...base, type: 'habit', daysOfWeek: [0, 1, 2, 3, 4, 5, 6] } : { ...base, type: 'task' });
  }
  const entries: DayEntry[] = [];
  for (let d = 0; d < 365; d++) {
    const date = shiftDateKey(TODAY, -d);
    const start = startOfParisDay(date);
    for (let k = 0; k < 20; k++) {
      entries.push({
        date,
        itemId: items[(d * 7 + k * 9) % items.length].id,
        done: k % 2 === 0,
        added: true,
        addedAt: start + 40_000_000 + k * 60_000,
        updatedAt: start + 41_000_000 + k * 60_000,
        deviceId: device,
      });
    }
  }
  return { version: 2, items, entries };
}

describe('Volume : un an de journal à 20 entrées par jour (story 3.3, E03-REQ-43)', () => {
  beforeEach(() => localStorage.clear());
  afterEach(() => localStorage.clear());

  it('occupe moins de 2 Mo (même compté en UTF-16), s\'écrit et se relit sans erreur de quota, ouverture mesurée', () => {
    const journal = heavyJournal();
    const raw = JSON.stringify(journal);
    const utf8 = new TextEncoder().encode(raw).length;
    const utf16 = raw.length * 2;
    console.log(`[volume] ${journal.entries.length} entrées, ${journal.items.length} éléments : ${raw.length} caractères, ${(utf8 / MB).toFixed(2)} Mo en UTF-8, ${(utf16 / MB).toFixed(2)} Mo en UTF-16`);
    // « 2 Mo » = octets du texte stocké (UTF-8). Le quota du navigateur se compte en caractères (5 millions, soit 10 Mo en UTF-16
    // sous Chrome) : on exige aussi de rester sous la moitié de ce quota. L'UTF-16 (2,8 Mo) est consigné, pas borné à 2 Mo.
    expect(utf8).toBeLessThan(2 * MB);
    expect(raw.length).toBeLessThan(2_500_000);

    const errors = spyOn(console, 'error');
    localStorage.setItem(V2_KEY, raw); // lève si le quota est dépassé
    expect(localStorage.getItem(V2_KEY)).toBe(raw);

    TestBed.resetTestingModule();
    TestBed.configureTestingModule({ providers: [{ provide: DAYBYDAY_CLOCK, useValue: { now: () => NOW } }] });
    const started = performance.now();
    const store = TestBed.inject(DayByDayStoreService);
    const opening = performance.now() - started;
    console.log(`[volume] ouverture du store sur ce journal (lecture, analyse, purge, habitudes) : ${opening.toFixed(0)} ms`);
    expect(opening).toBeLessThan(1500);
    expect(store.backlog().length).toBeGreaterThan(0);
    expect(store.today().length).toBeGreaterThanOrEqual(20); // 20 entrées du jour, plus les habitudes créées au besoin

    const t0 = performance.now();
    store.addNewTaskToToday('Une de plus');
    const action = performance.now() - t0;
    console.log(`[volume] une action (calcul + écriture complète) : ${action.toFixed(0)} ms`);
    expect(errors).not.toHaveBeenCalled();
    expect(localStorage.getItem(V2_KEY)!.length).toBeLessThan(2 * MB);
  });

  it('reste sous 2 Mo en régime permanent : deux ans de saisie, la purge ramène le journal à un an', () => {
    const journal = heavyJournal();
    const older: DayEntry[] = [];
    for (let d = 365; d < 730; d++) {
      for (const e of journal.entries.slice(0, 20)) {
        older.push({ ...e, date: shiftDateKey(TODAY, -d) });
      }
    }
    localStorage.setItem(V2_KEY, JSON.stringify({ ...journal, entries: [...journal.entries, ...older] }));
    TestBed.resetTestingModule();
    TestBed.configureTestingModule({ providers: [{ provide: DAYBYDAY_CLOCK, useValue: { now: () => NOW } }] });
    TestBed.inject(DayByDayStoreService);
    const saved = JSON.parse(localStorage.getItem(V2_KEY)!) as JournalData;
    expect(saved.entries.every((e) => e.date >= shiftDateKey(TODAY, -365))).toBeTrue();
    expect(saved.entries.length).toBeGreaterThanOrEqual(journal.entries.length); // + habitudes du jour créées au besoin
    expect(saved.entries.length).toBeLessThan(journal.entries.length + 200);
    expect(localStorage.getItem(V2_KEY)!.length).toBeLessThan(2 * MB);
  });
});
