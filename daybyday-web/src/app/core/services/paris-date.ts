/** Date civile et jour de la semaine en Europe/Paris, quel que soit le fuseau de l'appareil (E03-REQ-03). */

const PARIS = 'Europe/Paris';

let formatter: Intl.DateTimeFormat | undefined;

/** Date de Paris (YYYY-MM-DD) d'un instant en ms UTC. */
export function parisDateKey(ms: number): string {
  formatter ??= new Intl.DateTimeFormat('en-US', { timeZone: PARIS, year: 'numeric', month: '2-digit', day: '2-digit' });
  const parts = formatter.formatToParts(new Date(ms));
  const get = (type: string) => parts.find((p) => p.type === type)?.value ?? '';
  return `${get('year')}-${get('month')}-${get('day')}`;
}

export function isDateKey(value: unknown): value is string {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return false;
  }
  const [y, m, d] = value.split('-').map(Number);
  const date = new Date(Date.UTC(y, m - 1, d));
  return date.getUTCFullYear() === y && date.getUTCMonth() === m - 1 && date.getUTCDate() === d;
}

/** Jour de la semaine d'une date civile (0 = dimanche), indépendant de tout fuseau. */
export function weekdayOfDateKey(key: string): number {
  const [y, m, d] = key.split('-').map(Number);
  return new Date(Date.UTC(y, m - 1, d)).getUTCDay();
}

/** Jour de la semaine à Paris d'un instant. */
export function parisWeekday(ms: number): number {
  return weekdayOfDateKey(parisDateKey(ms));
}

/** Premier instant (ms UTC) d'une date civile de Paris. Le changement d'heure a lieu la nuit : minuit existe toujours. */
export function startOfParisDay(key: string): number {
  const [y, m, d] = key.split('-').map(Number);
  const utcMidnight = Date.UTC(y, m - 1, d);
  for (const offset of [3_600_000, 7_200_000]) {
    const t = utcMidnight - offset;
    if (parisDateKey(t) === key && parisDateKey(t - 1) !== key) {
      return t;
    }
  }
  return utcMidnight;
}

/** Date civile suivante (le lendemain), indépendante de tout fuseau. */
export function nextDateKey(key: string): string {
  const [y, m, d] = key.split('-').map(Number);
  return new Date(Date.UTC(y, m - 1, d + 1)).toISOString().slice(0, 10);
}

/** Date civile décalée de `days` jours (négatif = passé), indépendante de tout fuseau. */
export function shiftDateKey(key: string, days: number): string {
  const [y, m, d] = key.split('-').map(Number);
  return new Date(Date.UTC(y, m - 1, d + days)).toISOString().slice(0, 10);
}

/** Nombre de jours civils de `from` à `to` (négatif si `to` précède `from`). */
export function daysBetweenKeys(from: string, to: string): number {
  const [fy, fm, fd] = from.split('-').map(Number);
  const [ty, tm, td] = to.split('-').map(Number);
  return Math.round((Date.UTC(ty, tm - 1, td) - Date.UTC(fy, fm - 1, fd)) / 86_400_000);
}
