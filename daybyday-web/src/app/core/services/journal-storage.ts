import { DayEntry, HabitItem, Item, JournalData } from '../models/item.model';
import { isDateKey } from './paris-date';

/** Clé du journal V2 (items + entrées). */
export const V2_KEY = 'daybyday.v2';
/** Copie brute d'un V2 illisible, gardée avant qu'il soit réécrit. */
export const V2_CORRUPT_KEY = 'daybyday.v2.corrupt';
/** Identifiant d'appareil, dans sa propre clé. */
export const DEVICE_KEY = 'daybyday.deviceId';
/** Clé V1 : lue par la migration, jamais écrite ni supprimée. */
export const V1_KEY = 'daybyday.state';

export function newId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `id-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 12)}`;
}

export function entryKey(date: string, itemId: string): string {
  return `${date}|${itemId}`;
}

/** AD-2 : le plus récent `updatedAt` gagne, à égalité le plus grand `deviceId`. */
function newer(a: { updatedAt: number; deviceId: string }, b: { updatedAt: number; deviceId: string }): boolean {
  return a.updatedAt > b.updatedAt || (a.updatedAt === b.updatedAt && a.deviceId > b.deviceId);
}

const num = (v: unknown, fallback = 0): number => (typeof v === 'number' && Number.isFinite(v) ? v : fallback);
const str = (v: unknown, fallback = ''): string => (typeof v === 'string' ? v : fallback);

/** Lit le texte de `daybyday.v2` ; `null` quand il n'est pas un journal lisible. Corrige les champs, n'écarte que l'inutilisable. */
export function parseJournal(raw: string): JournalData | null {
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    return null;
  }
  const root = parsed as Record<string, unknown> | null;
  if (typeof root !== 'object' || root === null || root['version'] !== 2 || !Array.isArray(root['items']) || !Array.isArray(root['entries'])) {
    return null;
  }

  const items = new Map<string, Item>();
  for (const c of root['items'] as Record<string, unknown>[]) {
    if (typeof c !== 'object' || c === null || typeof c['id'] !== 'string' || (c['type'] !== 'task' && c['type'] !== 'habit')) {
      continue;
    }
    const base = {
      id: c['id'],
      name: str(c['name']),
      createdAt: str(c['createdAt']),
      updatedAt: num(c['updatedAt']),
      deviceId: str(c['deviceId']),
      ...(typeof c['deletedAt'] === 'number' ? { deletedAt: c['deletedAt'] } : {}),
    };
    const item: Item =
      c['type'] === 'task'
        ? { ...base, type: 'task' }
        : ({ ...base, type: 'habit', daysOfWeek: Array.isArray(c['daysOfWeek']) ? c['daysOfWeek'].filter((d: unknown) => Number.isInteger(d)) : [] } as HabitItem);
    const known = items.get(item.id);
    if (!known) {
      items.set(item.id, item);
    } else if (newer(item, known)) {
      items.set(item.id, { ...item }); // garde la position de la première occurrence (Map.set conserve l'ordre)
    }
  }

  const entries = new Map<string, DayEntry>();
  for (const c of root['entries'] as Record<string, unknown>[]) {
    if (typeof c !== 'object' || c === null || !isDateKey(c['date']) || typeof c['itemId'] !== 'string') {
      continue;
    }
    const entry: DayEntry = {
      date: c['date'],
      itemId: c['itemId'],
      done: c['done'] === true,
      added: c['added'] === true,
      addedAt: num(c['addedAt']),
      updatedAt: num(c['updatedAt']),
      deviceId: str(c['deviceId']),
      ...(typeof c['deletedAt'] === 'number' ? { deletedAt: c['deletedAt'] } : {}),
    };
    const key = entryKey(entry.date, entry.itemId);
    const known = entries.get(key);
    if (!known || newer(entry, known)) {
      entries.set(key, entry);
    }
  }

  return { version: 2, items: [...items.values()], entries: [...entries.values()] };
}
