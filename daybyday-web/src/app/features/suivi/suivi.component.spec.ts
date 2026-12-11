import { TestBed, ComponentFixture } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { LucideAngularModule } from 'lucide-angular';
import { SuiviComponent } from './suivi.component';
import { TodayComponent } from '../today/today.component';
import { DayByDayStoreService } from '../../core/services/day-by-day-store.service';
import { DAYBYDAY_CLOCK } from '../../core/services/clock';
import { V2_KEY } from '../../core/services/journal-storage';
import { DayEntry, Item } from '../../core/models/item.model';

// Story 4.1 : écran Suivi, vue Semaine. Aujourd'hui = vendredi 11 décembre 2026 (Paris), semaine du 7 au 13.
describe('SuiviComponent', () => {
  const CREATED = '2026-01-05T08:00:00.000Z';
  const DELETED = Date.parse('2026-12-09T10:00:00Z'); // suppression récente : la purge d'un an ne la touche pas
  let now: number;

  const task = (id: string, extra: { deletedAt?: number } = {}): Item => ({ id, type: 'task', name: id, createdAt: CREATED, updatedAt: 1, deviceId: 'd', ...extra });
  const entry = (date: string, itemId: string, done: boolean, extra: Partial<DayEntry> = {}): DayEntry => ({
    date, itemId, done, added: true, addedAt: 1, updatedAt: 1, deviceId: 'd', ...extra,
  });
  const seed = (items: Item[], entries: DayEntry[]) => localStorage.setItem(V2_KEY, JSON.stringify({ version: 2, items, entries }));

  /** Journal de test : lundi complet, mardi en partie, mercredi rien de coché, jeudi sans élément, vendredi (aujourd'hui) en partie. */
  const seedWeek = () =>
    seed(
      [task('a'), task('b'), task('c'), task('gone', { deletedAt: DELETED })],
      [
        entry('2026-12-07', 'a', true), entry('2026-12-07', 'b', true), entry('2026-12-07', 'c', true),
        entry('2026-12-08', 'a', true), entry('2026-12-08', 'b', false), entry('2026-12-08', 'c', false),
        entry('2026-12-09', 'a', false), entry('2026-12-09', 'b', false),
        entry('2026-12-11', 'a', true), entry('2026-12-11', 'b', false),
      ],
    );

  const create = (): ComponentFixture<SuiviComponent> => {
    const fixture = TestBed.createComponent(SuiviComponent);
    fixture.detectChanges();
    return fixture;
  };
  const el = (f: ComponentFixture<unknown>) => f.nativeElement as HTMLElement;
  const labels = (f: ComponentFixture<unknown>) => Array.from(el(f).querySelectorAll('.suivi__cells [role="img"]')).map((c) => c.getAttribute('aria-label'));
  const title = (f: ComponentFixture<unknown>) => el(f).querySelector('.suivi__title')!.textContent!.trim();
  const arrow = (f: ComponentFixture<unknown>, name: string) => el(f).querySelector<HTMLButtonElement>(`button[aria-label="${name}"]`)!;
  const click = (f: ComponentFixture<unknown>, name: string) => { arrow(f, name).click(); f.detectChanges(); };
  const at = (iso: string) => { now = Date.parse(iso); };

  beforeEach(() => {
    localStorage.clear();
    at('2026-12-11T12:00:00Z'); // vendredi
    TestBed.configureTestingModule({
      imports: [SuiviComponent],
      providers: [provideRouter([]), { provide: DAYBYDAY_CLOCK, useValue: { now: () => now } }],
    });
    TestBed.inject(LucideAngularModule);
  });
  afterEach(() => localStorage.clear());

  describe('structure (E04-REQ-03, 04, 05, 16)', () => {
    it('ouvre la semaine courante : titre, initiales L M M J V S D, sept cases, deux flèches nommées', () => {
      seedWeek();
      const f = create();
      expect(el(f).querySelector('h1')!.textContent!.trim()).toBe('Suivi');
      expect(title(f)).toBe('Semaine du 7 au 13 décembre');
      expect(Array.from(el(f).querySelectorAll('.suivi__initials span')).map((s) => s.textContent!.trim())).toEqual(['L', 'M', 'M', 'J', 'V', 'S', 'D']);
      expect(labels(f).length).toBe(7);
      const order = Array.from(el(f).querySelectorAll('.suivi__head > *')).map((n) => n.getAttribute('aria-label') ?? n.className);
      expect(order).toEqual(['Période précédente', 'suivi__title', 'Période suivante']);
    });

    it('affiche en permanence la légende des trois formes', () => {
      const f = create();
      const legend = Array.from(el(f).querySelectorAll('.suivi__legend li')).map((li) => li.textContent!.replace(/\s+/g, ' ').trim());
      expect(legend).toEqual(['Journée complète', '½ En partie', 'Pas faite']);
      expect(el(f).querySelectorAll('.suivi__legend .cell').length).toBe(3);
    });
  });

  describe('états des jours (E04-REQ-06 à 10, 12 à 15)', () => {
    it('complète, en partie, pas faite, jour sans élément, aujourd\'hui, à venir : libellés complets', () => {
      seedWeek();
      expect(labels(create())).toEqual([
        'lundi 7 décembre : complète',
        'mardi 8 décembre : en partie',
        'mercredi 9 décembre : pas faite',
        'jeudi 10 décembre : pas faite',
        "vendredi 11 décembre, aujourd'hui : en partie",
        'samedi 12 décembre : à venir',
        'dimanche 13 décembre : à venir',
      ]);
    });

    it('formes : coche, « ½ », vide, atténué ; le numéro du jour n\'est pas affiché', () => {
      seedWeek();
      const f = create();
      const cells = Array.from(el(f).querySelectorAll<HTMLElement>('.suivi__cells .cell'));
      expect(cells[0].classList).toContain('cell--complete');
      expect(cells[0].querySelector('lucide-icon')).not.toBeNull();
      expect(cells[1].classList).toContain('cell--partial');
      expect(cells[1].textContent!.trim()).toBe('½');
      expect(cells[2].textContent!.trim()).toBe('');
      expect(cells[2].className).toBe('cell');
      expect(cells[3].textContent!.trim()).toBe('');
      expect(cells[4].classList).toContain('cell--today');
      expect(cells[5].classList).toContain('cell--future');
      expect(cells[5].textContent!.trim()).toBe('');
      expect(cells.filter((c) => /\d/.test(c.textContent ?? '')).length).toBe(0);
      expect(cells.filter((c) => c.classList.contains('cell--today')).length).toBe(1);
    });

    it('la forme ne tient pas qu\'à la couleur : fond, bordure et contenu diffèrent d\'un état à l\'autre', () => {
      seedWeek();
      const f = create();
      const cells = Array.from(el(f).querySelectorAll<HTMLElement>('.suivi__cells .cell'));
      const s = (i: number) => getComputedStyle(cells[i]);
      expect(s(0).backgroundColor).not.toBe('rgba(0, 0, 0, 0)'); // plein
      expect(s(1).backgroundImage).toContain('repeating-linear-gradient'); // rayé
      expect(s(2).backgroundColor).toBe('rgba(0, 0, 0, 0)');
      expect(s(2).backgroundImage).toBe('none'); // vide
      expect(s(2).borderTopWidth).toBe('2px');
      expect(s(2).borderTopStyle).toBe('solid');
      expect(s(5).borderTopStyle).toBe('dashed'); // à venir : tirets
      expect(Number(s(5).opacity)).toBeCloseTo(0.35, 2);
      expect(s(4).outlineWidth).toBe('2px'); // aujourd'hui : anneau décalé de 2 px
      expect(s(4).outlineOffset).toBe('2px');
    });

    it('une entrée dont l\'élément a été supprimé depuis est comptée ; une entrée retirée ne l\'est pas', () => {
      seed(
        [task('a'), task('gone', { deletedAt: DELETED })],
        [
          entry('2026-12-07', 'a', true), entry('2026-12-07', 'gone', false), // élément supprimé depuis : comptée -> en partie
          entry('2026-12-08', 'a', true), entry('2026-12-08', 'gone', false, { deletedAt: DELETED }), // entrée retirée : non comptée -> complète
          entry('2026-12-09', 'gone', true, { deletedAt: DELETED }), // seule entrée retirée : aucun élément -> pas faite
        ],
      );
      expect(labels(create()).slice(0, 3)).toEqual(['lundi 7 décembre : en partie', 'mardi 8 décembre : complète', 'mercredi 9 décembre : pas faite']);
    });

    it('un journal vide donne sept cases « pas faite » ou « à venir », la légende et aucune phrase (E04-REQ-19)', () => {
      const f = create();
      expect(labels(f)).toEqual([
        'lundi 7 décembre : pas faite', 'mardi 8 décembre : pas faite', 'mercredi 9 décembre : pas faite', 'jeudi 10 décembre : pas faite',
        "vendredi 11 décembre, aujourd'hui : pas faite", 'samedi 12 décembre : à venir', 'dimanche 13 décembre : à venir',
      ]);
      expect(el(f).querySelector('.suivi__legend')).not.toBeNull();
      expect(el(f).querySelector('p, .empty-note')).toBeNull();
    });

    it('aucune statistique ni série ni score (E04-REQ-18)', () => {
      seedWeek();
      const text = el(create()).textContent!.toLowerCase();
      for (const forbidden of ['%', 'série', 'serie', 'streak', 'score', 'moyenne', 'jours complets', 'cases cochées', 'record']) {
        expect(text).not.toContain(forbidden);
      }
      expect(text).not.toMatch(/\d+\s*\/\s*\d+/);
    });

    it('aucune teinte rouge dans les styles calculés, en clair comme en sombre (E04-REQ-17)', () => {
      seedWeek();
      const f = create();
      const reddish = (css: string) => {
        const m = css.match(/rgba?\((\d+),\s*(\d+),\s*(\d+)/);
        if (!m) { return false; }
        const [r, g, b] = [Number(m[1]), Number(m[2]), Number(m[3])];
        return r > 150 && r > g + 60 && r > b + 60;
      };
      for (const theme of ['light', 'dark']) {
        document.documentElement.setAttribute('data-theme', theme);
        const offenders = Array.from(el(f).querySelectorAll<HTMLElement>('*')).filter((n) => {
          const s = getComputedStyle(n);
          return [s.color, s.backgroundColor, s.borderTopColor, s.outlineColor].some(reddish);
        });
        expect(offenders.length).withContext(theme).toBe(0);
      }
      document.documentElement.removeAttribute('data-theme');
    });
  });

  describe('aujourd\'hui en direct (E04-REQ-11)', () => {
    it('suit les coches de Today sans rechargement', () => {
      seed([task('a'), task('b')], [entry('2026-12-11', 'a', false), entry('2026-12-11', 'b', false)]);
      const store = TestBed.inject(DayByDayStoreService);
      const f = create();
      const today = () => labels(f)[4];
      expect(today()).toBe("vendredi 11 décembre, aujourd'hui : pas faite");
      store.toggleDone('a');
      f.detectChanges();
      expect(today()).toBe("vendredi 11 décembre, aujourd'hui : en partie");
      store.toggleDone('b');
      f.detectChanges();
      expect(today()).toBe("vendredi 11 décembre, aujourd'hui : complète");
      store.toggleDone('a');
      store.toggleDone('b');
      f.detectChanges();
      expect(today()).toBe("vendredi 11 décembre, aujourd'hui : pas faite");
    });

    it('une ligne ajoutée ou retirée de Today change aussitôt la case', () => {
      seed([task('a'), task('b')], [entry('2026-12-11', 'a', true)]);
      const store = TestBed.inject(DayByDayStoreService);
      const f = create();
      expect(labels(f)[4]).toContain('complète');
      store.addToToday('b');
      f.detectChanges();
      expect(labels(f)[4]).toContain('en partie');
      store.removeFromToday('b');
      f.detectChanges();
      expect(labels(f)[4]).toContain('complète');
    });

    it('supprimer un élément du Backlog retire sa ligne d\'aujourd\'hui ; le passé garde son entrée', () => {
      seed([task('a'), task('b')], [entry('2026-12-10', 'b', false), entry('2026-12-10', 'a', true), entry('2026-12-11', 'a', true), entry('2026-12-11', 'b', false)]);
      const store = TestBed.inject(DayByDayStoreService);
      const f = create();
      expect(labels(f)[3]).toContain('en partie');
      expect(labels(f)[4]).toContain('en partie');
      store.deleteItem('b');
      f.detectChanges();
      expect(labels(f)[4]).toContain('complète'); // Today n'a plus que « a »
      expect(labels(f)[3]).toContain('en partie'); // jeudi garde « b » (E04-REQ-10)
    });
  });

  describe('flèches et bornes (E04-REQ-20 à 23)', () => {
    it('semaine précédente et suivante, sept jours plus tôt ou plus tard', () => {
      seedWeek();
      const f = create();
      click(f, 'Période précédente');
      expect(title(f)).toBe('Semaine du 30 novembre au 6 décembre');
      expect(labels(f)[0]).toBe('lundi 30 novembre : pas faite');
      expect(el(f).querySelector('.cell--today')).toBeNull();
      expect(labels(f).some((l) => l!.includes('à venir'))).toBeFalse();
      click(f, 'Période suivante');
      expect(title(f)).toBe('Semaine du 7 au 13 décembre');
      expect(labels(f)[0]).toBe('lundi 7 décembre : complète');
    });

    it('pas de semaine future : la flèche suivante est visible, désactivée et annoncée telle', () => {
      const f = create();
      const next = arrow(f, 'Période suivante');
      expect(next.getAttribute('aria-disabled')).toBe('true');
      expect(getComputedStyle(next).display).not.toBe('none');
      expect(arrow(f, 'Période précédente').getAttribute('aria-disabled')).toBeNull();
      next.click();
      f.detectChanges();
      expect(title(f)).toBe('Semaine du 7 au 13 décembre');
    });

    it('remonte jusqu\'à la semaine contenant J-365 puis s\'arrête, flèche précédente désactivée', () => {
      const f = create();
      for (let i = 0; i < 52; i++) {
        expect(arrow(f, 'Période précédente').getAttribute('aria-disabled')).withContext(`semaine ${i}`).toBeNull();
        click(f, 'Période précédente');
      }
      expect(title(f)).toBe('Semaine du 8 au 14 décembre 2025'); // contient le jeudi 11 décembre 2025 = J-365
      expect(labels(f)[3]).toBe('jeudi 11 décembre 2025 : pas faite');
      const previous = arrow(f, 'Période précédente');
      expect(previous.getAttribute('aria-disabled')).toBe('true');
      expect(arrow(f, 'Période suivante').getAttribute('aria-disabled')).toBeNull();
      previous.click();
      f.detectChanges();
      expect(title(f)).toBe('Semaine du 8 au 14 décembre 2025');
    });

    it('un jour d\'il y a 364 jours s\'affiche avec son état ; la semaine de la borne montre aussi des jours plus vieux, sans état si le journal est purgé', () => {
      seed([task('a')], [entry('2025-12-12', 'a', true)]); // J-364
      const f = create();
      for (let i = 0; i < 52; i++) { click(f, 'Période précédente'); }
      expect(labels(f)[4]).toBe('vendredi 12 décembre 2025 : complète');
      expect(labels(f)[0]).toBe('lundi 8 décembre 2025 : pas faite');
    });

    it('garde le focus sur la flèche en butée (aria-disabled plutôt que disabled)', () => {
      const f = create();
      const next = arrow(f, 'Période suivante');
      expect(next.disabled).toBeFalse();
      next.focus();
      next.click();
      expect(document.activeElement).toBe(next);
    });
  });

  describe('changement de jour pendant que le Suivi est ouvert (E04-REQ-24)', () => {
    it('déplace le repère d\'aujourd\'hui et recalcule les jours à venir', () => {
      seedWeek();
      const store = TestBed.inject(DayByDayStoreService);
      const f = create();
      expect(labels(f)[4]).toContain("aujourd'hui");
      expect(labels(f)[5]).toContain('à venir');
      at('2026-12-12T12:00:00Z'); // samedi
      store.refreshDay();
      f.detectChanges();
      expect(labels(f)[4]).toBe('vendredi 11 décembre : en partie');
      expect(labels(f)[5]).toBe("samedi 12 décembre, aujourd'hui : pas faite");
      expect(labels(f)[6]).toBe('dimanche 13 décembre : à venir');
      expect(el(f).querySelectorAll('.cell--today').length).toBe(1);
    });

    it('dimanche 23 h 59 à lundi 0 h 00 de Paris : la semaine courante suit', () => {
      const store = TestBed.inject(DayByDayStoreService);
      at('2026-12-13T22:59:59Z'); // dimanche 23:59:59 à Paris
      store.refreshDay();
      const f = create();
      expect(title(f)).toBe('Semaine du 7 au 13 décembre');
      expect(labels(f)[6]).toBe("dimanche 13 décembre, aujourd'hui : pas faite");
      at('2026-12-13T23:00:00Z'); // lundi 14 00:00 à Paris
      store.refreshDay();
      f.detectChanges();
      expect(title(f)).toBe('Semaine du 14 au 20 décembre');
      expect(labels(f)[0]).toBe("lundi 14 décembre, aujourd'hui : pas faite");
      expect(labels(f)[1]).toBe('mardi 15 décembre : à venir');
    });

    it('une semaine passée reste affichée quand le jour change ; la borne d\'un an avance avec la date', () => {
      const store = TestBed.inject(DayByDayStoreService);
      const f = create();
      for (let i = 0; i < 52; i++) { click(f, 'Période précédente'); }
      expect(title(f)).toBe('Semaine du 8 au 14 décembre 2025');
      at('2026-12-14T12:00:00Z'); // lundi 14 : J-365 = dimanche 2025-12-14, même première semaine
      store.refreshDay();
      f.detectChanges();
      expect(title(f)).toBe('Semaine du 8 au 14 décembre 2025');
      at('2026-12-15T12:00:00Z'); // mardi 15 : J-365 = lundi 2025-12-15, la semaine du 8 sort de l'historique
      store.refreshDay();
      f.detectChanges();
      expect(title(f)).toBe('Semaine du 15 au 21 décembre 2025');
      expect(arrow(f, 'Période précédente').getAttribute('aria-disabled')).toBe('true');
    });

    it('à la minuit de Paris du dimanche au lundi, une semaine passée affichée ne bouge pas', () => {
      const store = TestBed.inject(DayByDayStoreService);
      at('2026-12-13T12:00:00Z');
      store.refreshDay();
      const f = create();
      click(f, 'Période précédente');
      at('2026-12-13T23:30:00Z'); // lundi 14 à Paris
      store.refreshDay();
      f.detectChanges();
      expect(title(f)).toBe('Semaine du 30 novembre au 6 décembre');
      expect(arrow(f, 'Période suivante').getAttribute('aria-disabled')).toBeNull();
    });
  });

  describe('dates de Paris et fuseaux (E04-REQ-03)', () => {
    it('dimanche 23 h 30 UTC = lundi 0 h 30 à Paris : on ouvre sur la nouvelle semaine', () => {
      at('2026-12-06T23:30:00Z');
      const f = create();
      expect(title(f)).toBe('Semaine du 7 au 13 décembre');
      expect(labels(f)[0]).toBe("lundi 7 décembre, aujourd'hui : pas faite");
    });

    it('lundi 22 h 59 UTC = lundi 23 h 59 à Paris : toujours lundi', () => {
      at('2026-12-07T22:59:00Z');
      expect(labels(create())[0]).toContain("aujourd'hui");
    });

    it('semaine du passage à l\'heure d\'été : sept jours, du 23 au 29 mars', () => {
      at('2026-03-29T20:30:00Z'); // dimanche 29 mars 22:30 à Paris (CEST)
      const f = create();
      expect(title(f)).toBe('Semaine du 23 au 29 mars');
      expect(labels(f).map((l) => l!.split(' ')[1])).toEqual(['23', '24', '25', '26', '27', '28', '29']);
      expect(labels(f)[6]).toContain("aujourd'hui");
    });

    it('semaine du retour à l\'heure d\'hiver : sept jours, du 19 au 25 octobre', () => {
      at('2026-10-25T22:30:00Z'); // dimanche 25 octobre 23:30 à Paris (CET)
      const f = create();
      expect(title(f)).toBe('Semaine du 19 au 25 octobre');
      expect(labels(f).map((l) => l!.split(' ')[1])).toEqual(['19', '20', '21', '22', '23', '24', '25']);
      expect(labels(f)[6]).toContain("aujourd'hui");
    });

    it('semaine à cheval sur deux années : titre et libellés portent l\'année', () => {
      at('2027-01-01T12:00:00Z');
      const f = create();
      expect(title(f)).toBe('Semaine du 28 décembre 2026 au 3 janvier 2027');
      expect(labels(f)[0]).toBe('lundi 28 décembre 2026 : pas faite');
      expect(labels(f)[4]).toBe("vendredi 1er janvier, aujourd'hui : pas faite");
    });
  });

  describe('lecture seule et hors-ligne (E04-REQ-25, 26)', () => {
    it('n\'écrit rien dans le journal et ne fait aucune requête, navigation comprise', () => {
      seedWeek();
      const fetchSpy = spyOn(window, 'fetch').and.callThrough();
      const xhrSpy = spyOn(XMLHttpRequest.prototype, 'open').and.callThrough();
      TestBed.inject(DayByDayStoreService); // l'ouverture du jour peut écrire une fois, avant le Suivi
      const afterOpen = localStorage.getItem(V2_KEY);
      const setItem = spyOn(Storage.prototype, 'setItem').and.callThrough();
      const f = create();
      click(f, 'Période précédente');
      click(f, 'Période précédente');
      click(f, 'Période suivante');
      expect(setItem).not.toHaveBeenCalled();
      expect(localStorage.getItem(V2_KEY)).toBe(afterOpen);
      expect(fetchSpy).not.toHaveBeenCalled();
      expect(xhrSpy).not.toHaveBeenCalled();
    });
  });

  describe('Today sans Suivi (E04-REQ-02, INV-1)', () => {
    it('Today n\'affiche aucune case ni donnée du Suivi', () => {
      seedWeek();
      const f = TestBed.createComponent(TodayComponent);
      f.detectChanges();
      expect(el(f).querySelector('.cell, .suivi, app-suivi')).toBeNull();
      expect(el(f).textContent).not.toContain('Suivi');
      expect(el(f).textContent).not.toContain('lundi 7 décembre');
    });
  });

  describe('volume : un an de journal (E04-REQ-25)', () => {
    it('365 jours à 20 entrées : les états de chaque semaine remontée sont exacts, sans lenteur', () => {
      const items: Item[] = Array.from({ length: 40 }, (_, i) => task(`i${i}`));
      const entries: DayEntry[] = [];
      for (let d = 0; d < 365; d++) {
        const dt = new Date(Date.UTC(2026, 11, 11 - d));
        const date = dt.toISOString().slice(0, 10);
        const doneCount = d % 4 === 0 ? 20 : d % 4 === 1 ? 7 : 0; // complète, en partie, pas faite, puis jour sans entrée
        if (d % 4 === 3) { continue; }
        for (let k = 0; k < 20; k++) { entries.push(entry(date, `i${(d + k) % 40}`, k < doneCount)); }
      }
      seed(items, entries);
      const started = performance.now();
      const f = create();
      for (let i = 0; i < 51; i++) { click(f, 'Période précédente'); }
      const elapsed = performance.now() - started;
      expect(title(f)).toBe('Semaine du 15 au 21 décembre 2025');
      // d = jours avant aujourd'hui ; d % 4 : 0 complète, 1 en partie, 2 rien de coché, 3 aucune entrée
      expect(labels(f).map((l) => l!.split(' : ')[1])).toEqual(['en partie', 'complète', 'pas faite', 'pas faite', 'en partie', 'complète', 'pas faite']);
      click(f, 'Période précédente');
      expect(labels(f)[4]).toBe('vendredi 12 décembre 2025 : complète'); // d = 364
      expect(elapsed).toBeLessThan(5000);
    });
  });
});
