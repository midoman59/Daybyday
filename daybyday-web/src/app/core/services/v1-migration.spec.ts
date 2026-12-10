import { migrateV1 } from './v1-migration';
import { JournalData } from '../models/item.model';

const DEVICE = 'dev-1';
const DAY = '2026-12-10';
const DAY_START = Date.parse('2026-12-09T23:00:00Z'); // minuit à Paris
const ctx = { deviceId: DEVICE, todayKey: DAY };

const task = (id: string, name: string, createdAt = '2026-11-01T08:00:00.000Z') => ({ id, type: 'task', name, createdAt });
const habit = (id: string, name: string, daysOfWeek: number[], createdAt = '2026-11-02T08:00:00.000Z') => ({ id, type: 'habit', name, daysOfWeek, createdAt });

function migrated(raw: string | null, c = ctx): JournalData {
  const result = migrateV1(raw, c);
  if (result.kind !== 'migrated') {
    throw new Error(`attendu migrated, reçu ${result.kind}`);
  }
  return result.data;
}

/** États V1 réalistes : ce que la V1 a pu écrire dans `daybyday.state`. */
const REALISTIC: Record<string, string> = {
  nominal: JSON.stringify({
    backlog: [task('t1', 'Appeler le plombier'), habit('h1', 'Sport', [1, 3, 4]), task('t2', 'Acheter du pain')],
    today: [{ itemId: 't2', done: true }, { itemId: 'h1', done: false }],
    currentDayKey: DAY,
  }),
  vide: JSON.stringify({ backlog: [], today: [], currentDayKey: '' }),
  objetVide: '{}',
  habitudeRetiree: JSON.stringify({
    backlog: [habit('h1', 'Lire', [4]), habit('h2', 'Marcher', [0, 4]), task('t1', 'Ranger')],
    today: [{ itemId: 't1', done: false }, { itemId: 'h2', done: true }],
    currentDayKey: DAY,
  }),
  jourPasse: JSON.stringify({
    backlog: [task('t1', 'Vieux'), habit('h1', 'Eau', [0, 1, 2, 3, 4, 5, 6])],
    today: [{ itemId: 't1', done: true }],
    currentDayKey: '2026-12-01',
  }),
  champsAbsents: JSON.stringify({ backlog: [task('t1', 'Seul')] }),
  gros: JSON.stringify({
    backlog: Array.from({ length: 300 }, (_, i) => (i % 5 === 0 ? habit(`h${i}`, `Habitude ${i}`, [i % 7]) : task(`t${i}`, `Tâche ${i}`))),
    today: Array.from({ length: 40 }, (_, i) => ({ itemId: i % 5 === 0 ? `h${i}` : `t${i}`, done: i % 3 === 0 })).filter((e) => Number(e.itemId.slice(1)) < 300),
    currentDayKey: DAY,
  }),
};

describe('migrateV1', () => {
  it('reprend éléments, Today, ordre et état coché (E03-REQ-06, 07, 08)', () => {
    const data = migrated(REALISTIC['nominal']);
    expect(data.items.map((i) => i.id)).toEqual(['t1', 'h1', 't2']);
    for (const item of data.items) {
      expect(item.updatedAt).toBe(Date.parse(item.createdAt));
      expect(item.deviceId).toBe(DEVICE);
      expect(item.deletedAt).toBeUndefined();
    }
    const live = data.entries.filter((e) => e.deletedAt === undefined).sort((a, b) => a.addedAt - b.addedAt);
    expect(live.map((e) => [e.date, e.itemId, e.done, e.added])).toEqual([
      [DAY, 't2', true, true],
      [DAY, 'h1', false, true],
    ]);
    expect(live[0].addedAt).toBe(DAY_START);
    expect(live[1].addedAt).toBe(DAY_START + 1);
    // h1 (jeudi) est dans Today : aucun marqueur de suppression
    expect(data.entries.some((e) => e.deletedAt !== undefined)).toBeFalse();
  });

  it('écrit un marqueur pour l\'habitude prévue ce jour-là absente du Today V1 (E03-REQ-09)', () => {
    const data = migrated(REALISTIC['habitudeRetiree']);
    const h1 = data.entries.find((e) => e.itemId === 'h1')!;
    expect(h1.date).toBe(DAY);
    expect(h1.deletedAt).toBe(DAY_START);
    expect(h1.added).toBeFalse();
    expect(data.entries.find((e) => e.itemId === 'h2')!.deletedAt).toBeUndefined();
    expect(data.entries.length).toBe(3);
  });

  it('prend les valeurs par défaut de la V1 quand des champs manquent (E03-REQ-06)', () => {
    const data = migrated(REALISTIC['champsAbsents']);
    expect(data.items.map((i) => i.id)).toEqual(['t1']);
    expect(data.entries).toEqual([]);
    expect(migrated(REALISTIC['objetVide']).items).toEqual([]);
    expect(migrated(REALISTIC['vide']).entries).toEqual([]);
  });

  it('date les entrées à currentDayKey même si ce jour est passé', () => {
    const data = migrated(REALISTIC['jourPasse']);
    expect(data.entries.every((e) => e.date === '2026-12-01')).toBeTrue();
    expect(data.entries.find((e) => e.itemId === 't1')!.done).toBeTrue();
    // 2026-12-01 est un mardi : l'habitude de tous les jours sans ligne reçoit un marqueur ce jour-là
    expect(data.entries.find((e) => e.itemId === 'h1')!.deletedAt).toBe(Date.parse('2026-11-30T23:00:00Z'));
  });

  it('repli sur la date de Paris quand currentDayKey est invalide', () => {
    const raw = JSON.stringify({ backlog: [task('t1', 'A')], today: [{ itemId: 't1', done: false }], currentDayKey: '10/12/2026' });
    expect(migrated(raw).entries[0].date).toBe(DAY);
  });

  it('ne lève rien et ne reprend rien d\'inventé sur un V1 abîmé (E03-REQ-12)', () => {
    expect(migrateV1(null, ctx).kind).toBe('none');
    for (const raw of ['{oups', '', 'null', '[]', '42', '"texte"', 'true']) {
      expect(migrateV1(raw, ctx).kind).withContext(raw).toBe('unreadable');
    }
  });

  it('ignore uniquement les enregistrements inutilisables', () => {
    const raw = JSON.stringify({
      backlog: [
        task('t1', 'Ok'),
        null,
        'texte',
        { type: 'task', name: 'sans id', createdAt: '2026-01-01T00:00:00Z' },
        { id: 'x', type: 'autre', name: 'type inconnu' },
        task('t1', 'doublon'),
        { id: 'h1', type: 'habit', name: 'Sport', daysOfWeek: [1, 1, 9, 'a', 3], createdAt: 'pas une date' },
        { id: 't3', type: 'task', name: 42, createdAt: 7 },
      ],
      today: [{ itemId: 't1', done: 'oui' }, { itemId: 'inconnu', done: true }, { itemId: 't1', done: true }, null, { done: true }],
      currentDayKey: DAY,
    });
    const data = migrated(raw);
    expect(data.items.map((i) => i.id)).toEqual(['t1', 'h1', 't3']);
    expect(data.items[0].name).toBe('Ok');
    expect(data.items[1]).toEqual(jasmine.objectContaining({ daysOfWeek: [1, 3], createdAt: 'pas une date', updatedAt: 0 }));
    expect(data.items[2]).toEqual(jasmine.objectContaining({ name: '', createdAt: '', updatedAt: 0 }));
    const live = data.entries.filter((e) => e.deletedAt === undefined);
    expect(live.map((e) => [e.itemId, e.done])).toEqual([['t1', false]]); // done non booléen => non coché
  });

  it('est déterministe : 100 migrations du même état donnent la même sortie (idempotence)', () => {
    for (const [name, raw] of Object.entries(REALISTIC)) {
      const first = JSON.stringify(migrated(raw));
      for (let i = 0; i < 100; i++) {
        expect(JSON.stringify(migrated(raw))).withContext(name).toBe(first);
      }
    }
  });

  it('ne perd aucun élément ni aucune ligne d\'un état réaliste volumineux', () => {
    const v1 = JSON.parse(REALISTIC['gros']);
    const data = migrated(REALISTIC['gros']);
    expect(data.items.map((i) => i.id)).toEqual(v1.backlog.map((i: { id: string }) => i.id));
    const live = data.entries.filter((e) => e.deletedAt === undefined).sort((a, b) => a.addedAt - b.addedAt);
    expect(live.map((e) => [e.itemId, e.done])).toEqual(v1.today.map((e: { itemId: string; done: boolean }) => [e.itemId, e.done]));
  });
});
