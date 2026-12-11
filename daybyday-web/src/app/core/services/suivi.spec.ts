import { DayCount, HISTORY_DAYS, clampMonthStart, daysInMonth, monthCells, monthOffset, monthStartOf, monthTitle, oldestMonthStart, shiftMonth, cellLabel, clampWeekStart, dayState, oldestWeekStart, weekCells, weekStartOf, weekTitle, weeksBack } from './suivi';
import { daysBetweenKeys, parisDateKey, shiftDateKey, weekdayOfDateKey } from './paris-date';

// Story 4.1 : calculs purs du Suivi (E04-REQ-04, 06 à 09, 12, 13, 15, 21, 22).
describe('Suivi : calculs', () => {
  describe('état d\'un jour (E04-REQ-06 à 09)', () => {
    it('complète : au moins une entrée, toutes cochées', () => {
      expect(dayState({ total: 3, done: 3 })).toBe('complete');
      expect(dayState({ total: 1, done: 1 })).toBe('complete');
    });
    it('en partie : au moins une cochée et au moins une non cochée', () => {
      expect(dayState({ total: 3, done: 1 })).toBe('partial');
      expect(dayState({ total: 2, done: 1 })).toBe('partial');
    });
    it('pas faite : rien de coché, ou aucune entrée', () => {
      expect(dayState({ total: 3, done: 0 })).toBe('none');
      expect(dayState({ total: 0, done: 0 })).toBe('none');
      expect(dayState(undefined)).toBe('none');
    });
  });

  describe('semaine du lundi au dimanche (E04-REQ-04)', () => {
    it('le lundi est son propre début, le dimanche appartient à la semaine du lundi précédent', () => {
      expect(weekStartOf('2026-12-07')).toBe('2026-12-07'); // lundi
      expect(weekStartOf('2026-12-11')).toBe('2026-12-07'); // vendredi
      expect(weekStartOf('2026-12-13')).toBe('2026-12-07'); // dimanche
      expect(weekStartOf('2026-12-14')).toBe('2026-12-14'); // lundi suivant
      expect(weekdayOfDateKey(weekStartOf('2027-01-01'))).toBe(1);
    });

    it('traverse un changement de mois et d\'année', () => {
      expect(weekStartOf('2027-01-01')).toBe('2026-12-28');
      expect(weekStartOf('2026-03-01')).toBe('2026-02-23');
    });

    it('sept jours consécutifs, même sur les nuits de changement d\'heure', () => {
      for (const start of ['2026-03-23', '2026-10-19', '2028-02-28']) {
        const cells = weekCells(start, '2030-01-01', new Map());
        expect(cells.map((c) => weekdayOfDateKey(c.date))).toEqual([1, 2, 3, 4, 5, 6, 0]);
        expect(daysBetweenKeys(cells[0].date, cells[6].date)).toBe(6);
      }
    });
  });

  describe('bornes d\'un an (E04-REQ-21, 22)', () => {
    it('la première semaine est celle de la date du jour moins 365 jours', () => {
      expect(oldestWeekStart('2026-12-11')).toBe('2025-12-08'); // J-365 = jeudi 2025-12-11
      expect(weeksBack(oldestWeekStart('2026-12-11'), '2026-12-11')).toBe(52);
      expect(weekStartOf(shiftDateKey('2026-12-11', -HISTORY_DAYS))).toBe('2025-12-08');
    });

    it('J-365 un lundi : la première semaine commence ce jour-là ; un dimanche : elle commence six jours avant', () => {
      expect(oldestWeekStart('2026-12-15')).toBe('2025-12-15'); // J-365 = lundi 2025-12-15
      expect(oldestWeekStart('2026-12-14')).toBe('2025-12-08'); // J-365 = dimanche 2025-12-14
    });

    it('année bissextile : 365 jours, pas « un an de calendrier »', () => {
      // 2028-03-01 moins 365 jours = 2027-03-02 (2028 compte 29 février)
      expect(shiftDateKey('2028-03-01', -365)).toBe('2027-03-02');
      expect(oldestWeekStart('2028-03-01')).toBe('2027-03-01');
      expect(shiftDateKey('2027-03-01', -365)).toBe('2026-03-01');
    });

    it('ramène une semaine hors bornes à la plus proche', () => {
      expect(clampWeekStart('2030-01-07', '2026-12-11')).toBe('2026-12-07');
      expect(clampWeekStart('2020-01-06', '2026-12-11')).toBe('2025-12-08');
      expect(clampWeekStart('2026-11-30', '2026-12-11')).toBe('2026-11-30');
    });
  });

  describe('titre de la période (E04-REQ-05)', () => {
    it('même mois : « Semaine du 7 au 13 décembre »', () => {
      expect(weekTitle('2026-12-07', '2026-12-11')).toBe('Semaine du 7 au 13 décembre');
    });
    it('deux mois : le mois suit chaque jour', () => {
      expect(weekTitle('2026-11-30', '2026-12-11')).toBe('Semaine du 30 novembre au 6 décembre');
      expect(weekTitle('2026-02-23', '2026-12-11')).toBe('Semaine du 23 février au 1er mars');
    });
    it('année : seulement quand elle n\'est pas l\'année courante, ou quand la semaine la change', () => {
      expect(weekTitle('2025-12-08', '2026-12-11')).toBe('Semaine du 8 au 14 décembre 2025');
      expect(weekTitle('2026-12-28', '2027-01-01')).toBe('Semaine du 28 décembre 2026 au 3 janvier 2027');
      expect(weekTitle('2026-12-28', '2026-12-30')).toBe('Semaine du 28 décembre 2026 au 3 janvier 2027');
    });
    it('« 1er » pour le premier du mois', () => {
      expect(weekTitle('2026-06-01', '2026-12-11')).toBe('Semaine du 1er au 7 juin');
    });
  });

  describe('libellé accessible (E04-REQ-13, 15)', () => {
    it('jour de la semaine, numéro, mois et état', () => {
      expect(cellLabel('2026-12-08', '2026-12-11', 'complete')).toBe('mardi 8 décembre : complète');
      expect(cellLabel('2026-12-07', '2026-12-11', 'partial')).toBe('lundi 7 décembre : en partie');
      expect(cellLabel('2026-12-09', '2026-12-11', 'none')).toBe('mercredi 9 décembre : pas faite');
      expect(cellLabel('2026-12-12', '2026-12-11', 'future')).toBe('samedi 12 décembre : à venir');
    });
    it('aujourd\'hui est dit dans le libellé', () => {
      expect(cellLabel('2026-12-11', '2026-12-11', 'partial')).toBe("vendredi 11 décembre, aujourd'hui : en partie");
    });
    it('l\'année s\'ajoute hors de l\'année courante', () => {
      expect(cellLabel('2025-12-31', '2026-12-11', 'none')).toBe('mercredi 31 décembre 2025 : pas faite');
      expect(cellLabel('2026-01-01', '2026-12-11', 'none')).toBe('jeudi 1er janvier : pas faite');
    });
  });

  describe('cases de la semaine', () => {
    const counts = new Map<string, DayCount>([
      ['2026-12-07', { total: 3, done: 3 }],
      ['2026-12-08', { total: 3, done: 1 }],
      ['2026-12-09', { total: 3, done: 0 }],
      ['2026-12-12', { total: 2, done: 2 }], // journal « du futur » (horloge reculée) : jamais affiché comme un état
    ]);

    it('états, jour sans élément, aujourd\'hui et jours à venir (E04-REQ-06 à 09, 12, 13)', () => {
      const cells = weekCells('2026-12-07', '2026-12-11', counts);
      expect(cells.map((c) => c.state)).toEqual(['complete', 'partial', 'none', 'none', 'none', 'future', 'future']);
      expect(cells.map((c) => c.isToday)).toEqual([false, false, false, false, true, false, false]);
      expect(cells[4].label).toBe("vendredi 11 décembre, aujourd'hui : pas faite");
    });

    it('une semaine entièrement à venir ne montre aucun état', () => {
      const cells = weekCells('2026-12-14', '2026-12-11', counts);
      expect(cells.every((c) => c.state === 'future' && !c.isToday)).toBeTrue();
    });
  });

  describe('bornes de fuseau : la date vient de Paris, pas de l\'appareil (E04-REQ-03, 24)', () => {
    const key = (iso: string) => parisDateKey(Date.parse(iso));
    it('dimanche soir UTC, déjà lundi à Paris', () => {
      expect(key('2026-12-06T22:59:59Z')).toBe('2026-12-06');
      expect(key('2026-12-06T23:00:00Z')).toBe('2026-12-07');
      expect(weekStartOf(key('2026-12-06T23:00:00Z'))).toBe('2026-12-07');
      expect(weekStartOf(key('2026-12-06T22:59:59Z'))).toBe('2026-11-30');
    });
    it('changements d\'heure : minuit de Paris', () => {
      expect(key('2026-03-28T22:59:59Z')).toBe('2026-03-28'); // avant le passage à l'heure d'été (dimanche 29 mars)
      expect(key('2026-03-28T23:00:00Z')).toBe('2026-03-29');
      expect(key('2026-03-29T21:59:59Z')).toBe('2026-03-29'); // CEST : minuit à 22:00 UTC
      expect(key('2026-03-29T22:00:00Z')).toBe('2026-03-30');
      expect(key('2026-10-24T21:59:59Z')).toBe('2026-10-24'); // retour à l'heure d'hiver (dimanche 25 octobre)
      expect(key('2026-10-24T22:00:00Z')).toBe('2026-10-25');
      expect(key('2026-10-25T22:59:59Z')).toBe('2026-10-25'); // CET : minuit à 23:00 UTC
      expect(key('2026-10-25T23:00:00Z')).toBe('2026-10-26');
    });
  });
  // Story 4.2 : vue Mois (E04-REQ-31, 33 à 37).
  describe('vue Mois', () => {
    it('longueur du mois : 28, 29, 30 et 31 jours (années bissextiles comprises)', () => {
      expect(daysInMonth('2026-02-01')).toBe(28);
      expect(daysInMonth('2028-02-01')).toBe(29);
      expect(daysInMonth('2100-02-01')).toBe(28); // siècle non bissextile
      expect(daysInMonth('2000-02-01')).toBe(29);
      expect(daysInMonth('2026-04-01')).toBe(30);
      expect(daysInMonth('2026-12-01')).toBe(31);
      expect(daysInMonth('2026-01-01')).toBe(31);
    });

    it('le premier jour se place sous son jour de la semaine, lundi en tête', () => {
      expect(monthOffset('2026-12-01')).toBe(1); // mardi
      expect(monthOffset('2026-06-01')).toBe(0); // lundi
      expect(monthOffset('2026-11-01')).toBe(6); // dimanche : six lignes pour 30 jours
      expect(monthOffset('2026-02-01')).toBe(6); // dimanche
    });

    it('mois voisin : janvier/décembre, une seule année à la fois', () => {
      expect(shiftMonth('2026-12-01', 1)).toBe('2027-01-01');
      expect(shiftMonth('2026-01-01', -1)).toBe('2025-12-01');
      expect(shiftMonth('2026-03-01', -1)).toBe('2026-02-01');
      expect(shiftMonth('2026-12-01', -12)).toBe('2025-12-01');
    });

    it('début de mois, titre et nombre de cases', () => {
      expect(monthStartOf('2026-12-31')).toBe('2026-12-01');
      expect(monthTitle('2026-12-01')).toBe('Décembre 2026');
      expect(monthTitle('2026-02-01')).toBe('Février 2026');
      expect(monthTitle('2025-08-01')).toBe('Août 2025');
      expect(monthCells('2026-02-01', '2026-12-11', new Map()).length).toBe(28);
      expect(monthCells('2028-02-01', '2028-02-29', new Map()).length).toBe(29);
      expect(monthCells('2026-04-01', '2026-12-11', new Map()).length).toBe(30);
      expect(monthCells('2026-12-01', '2026-12-11', new Map()).length).toBe(31);
    });

    it('bornes : le mois contenant J-365, jamais après le mois courant', () => {
      expect(oldestMonthStart('2026-12-11')).toBe('2025-12-01');
      expect(oldestMonthStart('2026-12-31')).toBe('2025-12-01'); // J-365 = 31/12/2025
      expect(oldestMonthStart('2026-01-01')).toBe('2025-01-01');
      expect(oldestMonthStart('2028-03-01')).toBe('2027-03-01'); // 2028 bissextile : J-365 = 2 mars 2027
      expect(oldestMonthStart('2028-12-31')).toBe('2028-01-01'); // J-365 = 1er janvier 2028 (bissextile)
      expect(clampMonthStart('2024-01-01', '2026-12-11')).toBe('2025-12-01');
      expect(clampMonthStart('2027-05-01', '2026-12-11')).toBe('2026-12-01');
      expect(clampMonthStart('2026-06-01', '2026-12-11')).toBe('2026-06-01');
    });

    it('mêmes états et libellés que la semaine, jours après aujourd\'hui « à venir »', () => {
      const counts = new Map<string, DayCount>([['2026-12-08', { total: 3, done: 1 }], ['2026-12-07', { total: 2, done: 2 }]]);
      const month = monthCells('2026-12-01', '2026-12-11', counts);
      const week = weekCells('2026-12-07', '2026-12-11', counts);
      for (const w of week) {
        expect(month.find((c) => c.date === w.date)).toEqual(w);
      }
      expect(month[6].label).toBe('lundi 7 décembre : complète');
      expect(month[7].label).toBe('mardi 8 décembre : en partie');
      expect(month[10].label).toBe("vendredi 11 décembre, aujourd'hui : pas faite");
      expect(month[11].state).toBe('future');
      expect(month[30].label).toBe('jeudi 31 décembre : à venir');
      expect(month.filter((c) => c.isToday).length).toBe(1);
    });

    it('mois d\'un autre exercice : l\'année apparaît dans les libellés', () => {
      const cells = monthCells('2025-12-01', '2026-12-11', new Map());
      expect(cells[0].label).toBe('lundi 1er décembre 2025 : pas faite');
    });
  });
});
