import { DayEntry, Item, JournalData } from '../models/item.model';
import { daysBetweenKeys, parisDateKey, shiftDateKey } from './paris-date';

/** « Plus d'un an » : plus de 365 jours avant la date du jour à Paris (E03-REQ-38, 39). */
export const RETENTION_DAYS = 365;
/**
 * Garde-fou d'horloge : si l'utilisateur n'a rien fait depuis plus de ce nombre de jours, la purge est sautée (une
 * horloge réglée en avance ne doit pas effacer un an de journal d'un coup). Les entrées créées automatiquement à
 * l'ouverture ne comptent pas comme activité : la purge reprend à la première action de l'utilisateur.
 */
export const IDLE_GUARD_DAYS = 31;

export interface PurgeStats {
  entries: number;
  items: number;
  /** Tasks supprimées avec leur entrée cochée de plus d'un an (E03-REQ-40). */
  tasks: number;
}

export interface PurgeResult {
  data: JournalData;
  changed: boolean;
  stats: PurgeStats;
}

/** Entrée créée toute seule à l'ouverture (habitude du jour) et jamais touchée : pas une activité de l'utilisateur. */
const isAutomatic = (e: DayEntry): boolean => e.deviceId === 'auto';

/** Dernier jour d'activité de l'utilisateur (entrée non automatique la plus récente ou dernière modification d'un élément), `''` si aucun. */
export function newestActivityKey(data: JournalData): string {
  let newest = '';
  for (const e of data.entries) {
    if (e.date > newest && !isAutomatic(e)) {
      newest = e.date;
    }
  }
  let latestMs = 0;
  for (const i of data.items) {
    latestMs = Math.max(latestMs, i.updatedAt);
  }
  if (latestMs > 0) {
    const key = parisDateKey(latestMs);
    if (key > newest) {
      newest = key;
    }
  }
  return newest;
}

/** Vrai quand la purge doit être sautée : aucune activité récente, donc date du jour peu fiable (garde-fou d'horloge). */
export function isPurgeUnsafe(data: JournalData, todayKey: string): boolean {
  const newest = newestActivityKey(data);
  return newest !== '' && daysBetweenKeys(newest, todayKey) > IDLE_GUARD_DAYS;
}

/**
 * Purge pure du journal (E03-REQ-38 à 40). Ne touche pas à l'entrée : renvoie le même objet quand rien n'est à purger.
 *  1. entrées datées de plus d'un an ;
 *  2. éléments et entrées marqués supprimés depuis plus d'un an (et les entrées d'un élément ainsi purgé) ;
 *  3. une Task dont la purge ferait sortir la dernière entrée cochée (donc réapparaître au Backlog) est supprimée
 *     avec ses entrées : le Backlog affiché ne change pas. Exception de prudence : une Task qui a encore une ligne
 *     vivante aujourd'hui ou plus tard garde ses entrées cochées anciennes (elle n'est jamais supprimée de force).
 * Jamais touchés : les entrées d'aujourd'hui ou futures, les Habits vivantes, les éléments vivants autres que ces Tasks.
 */
export function purgeJournal(data: JournalData, todayKey: string): PurgeResult {
  const cutoff = shiftDateKey(todayKey, -RETENTION_DAYS);
  const markerOld = (ms: number | undefined): boolean => ms !== undefined && parisDateKey(ms) < cutoff;
  const dateOld = (e: DayEntry): boolean => e.date < cutoff;

  const goneItems = new Set<string>();
  for (const i of data.items) {
    if (markerOld(i.deletedAt)) {
      goneItems.add(i.id);
    }
  }

  let dropped = (e: DayEntry): boolean => dateOld(e) || markerOld(e.deletedAt) || goneItems.has(e.itemId);
  const doneBefore = (e: DayEntry): boolean => e.done && e.deletedAt === undefined && e.date < todayKey;

  // Tasks vivantes dont la purge retire une entrée cochée qui les cachait du Backlog.
  const taskById = new Map<string, Item>(data.items.filter((i) => i.type === 'task' && i.deletedAt === undefined).map((i) => [i.id, i]));
  const lostDone = new Set<string>();
  const stillHidden = new Set<string>();
  const stillLive = new Set<string>(); // ligne vivante aujourd'hui ou plus tard
  for (const e of data.entries) {
    if (!taskById.has(e.itemId)) {
      continue;
    }
    if (doneBefore(e)) {
      (dropped(e) ? lostDone : stillHidden).add(e.itemId);
    }
    if (e.deletedAt === undefined && e.date >= todayKey) {
      stillLive.add(e.itemId);
    }
  }
  const goneTasks = new Set<string>();
  const keepOldDone = new Set<string>();
  for (const id of lostDone) {
    if (stillHidden.has(id)) {
      continue; // une autre entrée cochée de moins d'un an la cache toujours
    }
    (stillLive.has(id) ? keepOldDone : goneTasks).add(id);
  }

  const baseDropped = dropped;
  dropped = (e) => goneTasks.has(e.itemId) || (baseDropped(e) && !(keepOldDone.has(e.itemId) && doneBefore(e)));

  const entries = data.entries.filter((e) => !dropped(e));
  const items = data.items.filter((i) => !goneItems.has(i.id) && !goneTasks.has(i.id));
  const stats: PurgeStats = {
    entries: data.entries.length - entries.length,
    items: data.items.length - items.length,
    tasks: goneTasks.size,
  };
  if (stats.entries === 0 && stats.items === 0) {
    return { data, changed: false, stats };
  }
  return { data: { version: 2, items, entries }, changed: true, stats };
}
