import { daysBetweenKeys, shiftDateKey, weekdayOfDateKey } from './paris-date';

/** Écran Suivi (E04) : calculs purs sur des dates civiles de Paris (YYYY-MM-DD), sans fuseau d'appareil, sans écriture. */

/** Entrées non supprimées d'une date : `total` et, parmi elles, `done` cochées. */
export interface DayCount {
  total: number;
  done: number;
}

/** Les trois états d'un jour (AD-3), plus `future` pour un jour postérieur à la date du jour. */
export type DayState = 'complete' | 'partial' | 'none';
export type CellState = DayState | 'future';

/** Jours d'historique affichables (comme la purge de E03) : jusqu'à la semaine contenant « aujourd'hui − 365 jours ». */
export const HISTORY_DAYS = 365;

export const DAY_INITIALS = ['L', 'M', 'M', 'J', 'V', 'S', 'D'] as const;

const WEEKDAYS = ['dimanche', 'lundi', 'mardi', 'mercredi', 'jeudi', 'vendredi', 'samedi'];
const MONTHS = ['janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre'];

const STATE_WORDS: Record<CellState, string> = {
  complete: 'complète',
  partial: 'en partie',
  none: 'pas faite',
  future: 'à venir',
};

export interface SuiviCell {
  date: string;
  state: CellState;
  isToday: boolean;
  /** Nom accessible complet, ex. « lundi 8 décembre : complète ». */
  label: string;
}

/** E04-REQ-06 à 09 : complète = au moins une entrée, toutes cochées ; en partie = au moins une cochée et une non cochée ; sinon pas faite. */
export function dayState(count: DayCount | undefined): DayState {
  if (!count || count.total === 0 || count.done === 0) {
    return 'none';
  }
  return count.done === count.total ? 'complete' : 'partial';
}

/** Lundi de la semaine contenant `key` (la semaine va du lundi au dimanche, E04-REQ-04). */
export function weekStartOf(key: string): string {
  return shiftDateKey(key, -((weekdayOfDateKey(key) + 6) % 7));
}

/** Première semaine affichable : celle contenant la date du jour moins 365 jours (E04-REQ-21). */
export function oldestWeekStart(today: string): string {
  return weekStartOf(shiftDateKey(today, -HISTORY_DAYS));
}

/** Ramène un lundi dans les bornes : pas avant la semaine de J−365, pas après la semaine courante (E04-REQ-21, 22). */
export function clampWeekStart(start: string, today: string): string {
  const newest = weekStartOf(today);
  const oldest = oldestWeekStart(today);
  return start > newest ? newest : start < oldest ? oldest : start;
}

const parts = (key: string): [number, number, number] => {
  const [y, m, d] = key.split('-').map(Number);
  return [y, m, d];
};

const dayNumber = (d: number): string => (d === 1 ? '1er' : String(d));

/** « Semaine du 7 au 13 décembre » ; le mois ou l'année n'apparaissent que quand la semaine les change ou quand l'année n'est pas l'année courante. */
export function weekTitle(start: string, today: string): string {
  const [y1, m1, d1] = parts(start);
  const [y2, m2, d2] = parts(shiftDateKey(start, 6));
  const currentYear = parts(today)[0];
  if (y1 !== y2) {
    return `Semaine du ${dayNumber(d1)} ${MONTHS[m1 - 1]} ${y1} au ${dayNumber(d2)} ${MONTHS[m2 - 1]} ${y2}`;
  }
  const year = y2 === currentYear ? '' : ` ${y2}`;
  if (m1 !== m2) {
    return `Semaine du ${dayNumber(d1)} ${MONTHS[m1 - 1]} au ${dayNumber(d2)} ${MONTHS[m2 - 1]}${year}`;
  }
  return `Semaine du ${dayNumber(d1)} au ${dayNumber(d2)} ${MONTHS[m2 - 1]}${year}`;
}

/** « lundi 8 décembre : complète » ; « vendredi 11 décembre, aujourd'hui : en partie » ; « samedi 12 décembre : à venir » (E04-REQ-13, 15). */
export function cellLabel(date: string, today: string, state: CellState): string {
  const [y, m, d] = parts(date);
  const year = y === parts(today)[0] ? '' : ` ${y}`;
  const marker = date === today ? ", aujourd'hui" : '';
  return `${WEEKDAYS[weekdayOfDateKey(date)]} ${dayNumber(d)} ${MONTHS[m - 1]}${year}${marker} : ${STATE_WORDS[state]}`;
}

/** Les sept jours de la semaine commençant à `start`, avec leur état calculé depuis `counts` (date → entrées non supprimées). */
export function weekCells(start: string, today: string, counts: ReadonlyMap<string, DayCount>): SuiviCell[] {
  return Array.from({ length: 7 }, (_, i) => {
    const date = shiftDateKey(start, i);
    const state: CellState = date > today ? 'future' : dayState(counts.get(date));
    return { date, state, isToday: date === today, label: cellLabel(date, today, state) };
  });
}

/** Nombre de semaines entre la semaine affichée et la semaine courante (≥ 0), pour les tests et les bornes. */
export function weeksBack(start: string, today: string): number {
  return daysBetweenKeys(start, weekStartOf(today)) / 7;
}

// --- Vue Mois (story 4.2, E04-REQ-31 à 37) : mois civil de Paris, ancré sur le premier jour (YYYY-MM-01). ---

/** Premier jour du mois contenant `key`. */
export function monthStartOf(key: string): string {
  return `${key.slice(0, 7)}-01`;
}

/** Premier jour du mois suivant (`delta` = 1) ou précédent (`delta` = -1) celui de `start`. */
export function shiftMonth(start: string, delta: number): string {
  const [y, m] = parts(start);
  const index = y * 12 + (m - 1) + delta;
  const year = Math.floor(index / 12);
  return `${String(year).padStart(4, '0')}-${String((index % 12) + 1).padStart(2, '0')}-01`;
}

/** Premier mois affichable : celui contenant la date du jour moins 365 jours (E04-REQ-34). */
export function oldestMonthStart(today: string): string {
  return monthStartOf(shiftDateKey(today, -HISTORY_DAYS));
}

/** Ramène un début de mois dans les bornes : pas avant le mois de J−365, pas après le mois courant (E04-REQ-34, 35). */
export function clampMonthStart(start: string, today: string): string {
  const newest = monthStartOf(today);
  const oldest = oldestMonthStart(today);
  return start > newest ? newest : start < oldest ? oldest : start;
}

/** « Décembre 2026 » : l'année est toujours donnée (maquette). */
export function monthTitle(start: string): string {
  const [y, m] = parts(start);
  const name = MONTHS[m - 1];
  return `${name[0].toUpperCase()}${name.slice(1)} ${y}`;
}

/** Nombre de jours du mois de `start` (28, 29, 30 ou 31). */
export function daysInMonth(start: string): number {
  return daysBetweenKeys(start, shiftMonth(start, 1));
}

/** Colonne (0 = lundi) du premier jour du mois : décalage de la grille de sept colonnes lundi→dimanche (E04-REQ-31). */
export function monthOffset(start: string): number {
  return (weekdayOfDateKey(start) + 6) % 7;
}

/** Une case par jour du mois, mêmes états et libellés que la semaine (E04-REQ-36). */
export function monthCells(start: string, today: string, counts: ReadonlyMap<string, DayCount>): SuiviCell[] {
  return Array.from({ length: daysInMonth(start) }, (_, i) => {
    const date = shiftDateKey(start, i);
    const state: CellState = date > today ? 'future' : dayState(counts.get(date));
    return { date, state, isToday: date === today, label: cellLabel(date, today, state) };
  });
}
