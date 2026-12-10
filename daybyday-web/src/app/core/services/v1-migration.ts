import { DayEntry, HabitItem, Item, JournalData, TaskItem } from '../models/item.model';
import { isDateKey, startOfParisDay, weekdayOfDateKey } from './paris-date';

export interface MigrationContext {
  deviceId: string;
  /** Date de Paris à l'ouverture : repli quand `currentDayKey` est absent ou invalide. */
  todayKey: string;
}

export type MigrationResult =
  | { kind: 'none' } // pas de clé V1
  | { kind: 'unreadable' } // V1 présent mais pas un état JSON lisible
  | { kind: 'migrated'; data: JournalData };

/**
 * Convertit le texte de `daybyday.state` en journal V2 (AD-8). Fonction pure : ne touche à aucun stockage et
 * donne la même sortie pour le même texte et le même contexte (E03-REQ-06 à 12). Le V1 n'est jamais corrigé,
 * seulement lu : un enregistrement inutilisable est ignoré, le V1 restant la sauvegarde.
 */
export function migrateV1(raw: string | null, ctx: MigrationContext): MigrationResult {
  if (raw === null) {
    return { kind: 'none' };
  }
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    return { kind: 'unreadable' };
  }
  if (typeof parsed !== 'object' || parsed === null || Array.isArray(parsed)) {
    return { kind: 'unreadable' };
  }
  const state = parsed as Record<string, unknown>;

  const items: Item[] = [];
  const seen = new Set<string>();
  for (const candidate of Array.isArray(state['backlog']) ? state['backlog'] : []) {
    const item = convertItem(candidate, ctx.deviceId);
    if (item && !seen.has(item.id)) {
      seen.add(item.id);
      items.push(item);
    }
  }

  const dayKey = isDateKey(state['currentDayKey']) ? state['currentDayKey'] : ctx.todayKey;
  const dayStart = startOfParisDay(dayKey);
  const entries: DayEntry[] = [];
  const inToday = new Set<string>();
  let rank = 0;
  for (const candidate of Array.isArray(state['today']) ? state['today'] : []) {
    const itemId = (candidate as { itemId?: unknown } | null)?.itemId;
    if (typeof itemId !== 'string' || !seen.has(itemId) || inToday.has(itemId)) {
      continue; // orphelin ou doublon : invisible en V1 aussi
    }
    inToday.add(itemId);
    entries.push({
      date: dayKey,
      itemId,
      done: (candidate as { done?: unknown }).done === true,
      added: true,
      addedAt: dayStart + rank,
      updatedAt: dayStart,
      deviceId: ctx.deviceId,
    });
    rank += 1;
  }

  // Habitude prévue ce jour-là et retirée de Today : marqueur, pour que la création automatique ne la ressuscite pas.
  const weekday = weekdayOfDateKey(dayKey);
  for (const item of items) {
    if (item.type === 'habit' && item.daysOfWeek.includes(weekday) && !inToday.has(item.id)) {
      entries.push({
        date: dayKey,
        itemId: item.id,
        done: false,
        added: false,
        addedAt: 0,
        updatedAt: dayStart,
        deviceId: ctx.deviceId,
        deletedAt: dayStart,
      });
    }
  }

  return { kind: 'migrated', data: { version: 2, items, entries } };
}

function convertItem(candidate: unknown, deviceId: string): Item | null {
  if (typeof candidate !== 'object' || candidate === null) {
    return null;
  }
  const c = candidate as Record<string, unknown>;
  if (typeof c['id'] !== 'string' || c['id'] === '' || (c['type'] !== 'task' && c['type'] !== 'habit')) {
    return null;
  }
  const createdAt = typeof c['createdAt'] === 'string' ? c['createdAt'] : '';
  const parsedAt = Date.parse(createdAt);
  const base = {
    id: c['id'],
    name: typeof c['name'] === 'string' ? c['name'] : '',
    createdAt,
    updatedAt: Number.isNaN(parsedAt) ? 0 : parsedAt,
    deviceId,
  };
  if (c['type'] === 'task') {
    return { ...base, type: 'task' } satisfies TaskItem;
  }
  const days = Array.isArray(c['daysOfWeek']) ? c['daysOfWeek'] : [];
  const daysOfWeek = [...new Set(days.filter((d): d is number => Number.isInteger(d) && d >= 0 && d <= 6))];
  return { ...base, type: 'habit', daysOfWeek } satisfies HabitItem;
}
