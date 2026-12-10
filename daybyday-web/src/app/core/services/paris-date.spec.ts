import { isDateKey, parisDateKey, parisWeekday, startOfParisDay, weekdayOfDateKey } from './paris-date';

describe('paris-date', () => {
  it('donne la date de Paris autour du passage à l\'heure d\'été (E03-REQ-03)', () => {
    expect(parisDateKey(Date.parse('2026-03-28T23:30:00Z'))).toBe('2026-03-29'); // 00:30 CET
    expect(parisDateKey(Date.parse('2026-03-29T22:30:00Z'))).toBe('2026-03-30'); // 00:30 CEST
    expect(parisDateKey(Date.parse('2026-03-29T21:59:00Z'))).toBe('2026-03-29'); // 23:59 CEST
  });

  it('donne le jour de la semaine de Paris, pas celui de l\'appareil', () => {
    expect(parisWeekday(Date.parse('2026-03-28T23:30:00Z'))).toBe(0); // dimanche 29 mars
    expect(parisWeekday(Date.parse('2026-03-29T22:30:00Z'))).toBe(1); // lundi 30 mars
    expect(weekdayOfDateKey('2026-12-10')).toBe(4);
  });

  it('trouve le premier instant d\'une date de Paris, été comme hiver', () => {
    expect(startOfParisDay('2026-12-10')).toBe(Date.parse('2026-12-09T23:00:00Z'));
    expect(startOfParisDay('2026-07-01')).toBe(Date.parse('2026-06-30T22:00:00Z'));
    expect(startOfParisDay('2026-03-29')).toBe(Date.parse('2026-03-28T23:00:00Z'));
    expect(startOfParisDay('2026-10-25')).toBe(Date.parse('2026-10-24T22:00:00Z'));
  });

  it('valide les dates civiles', () => {
    expect(isDateKey('2026-02-28')).toBeTrue();
    expect(isDateKey('2026-02-30')).toBeFalse();
    expect(isDateKey('2026-2-3')).toBeFalse();
    expect(isDateKey(20260101)).toBeFalse();
    expect(isDateKey('')).toBeFalse();
  });
});
