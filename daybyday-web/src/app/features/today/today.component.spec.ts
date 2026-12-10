import { TestBed, fakeAsync, tick } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { LucideAngularModule } from 'lucide-angular';
import { TodayComponent } from './today.component';
import { ENCOURAGEMENTS } from './encouragement';
import { DayByDayStoreService } from '../../core/services/day-by-day-store.service';

describe('TodayComponent', () => {
  let store: DayByDayStoreService;

  function create() {
    const fixture = TestBed.createComponent(TodayComponent);
    fixture.detectChanges();
    return fixture;
  }
  const text = (el: Element, sel: string) => el.querySelector(sel)?.textContent?.trim();

  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({ imports: [TodayComponent], providers: [provideRouter([])] });
    TestBed.inject(LucideAngularModule);
    store = TestBed.inject(DayByDayStoreService);
  });

  afterEach(() => localStorage.clear());

  it('affiche l\'état vide avec un anneau 0/0', () => {
    const el: HTMLElement = create().nativeElement;
    expect(text(el, '.today__empty')).toBe("Rien de prévu aujourd'hui.");
    expect(text(el, '.ring__text')).toBe('0/0');
    expect(el.querySelectorAll('.today__action').length).toBe(2);
  });

  it('affiche héros, anneau c/n, liste et compteur des éléments ajoutables', () => {
    ['a', 'b', 'c', 'd', 'e'].forEach((n) => store.addNewTaskToToday(n));
    store.addTask('reste au backlog');
    const fixture = create();
    const el: HTMLElement = fixture.nativeElement;
    expect(text(el, 'h1')).toBe("Aujourd'hui");
    expect(text(el, '.ring__text')).toBe('0/5');
    expect(el.querySelector('.ring')?.getAttribute('aria-label')).toBe('0 sur 5 faites');
    expect(Array.from(el.querySelectorAll('.today-item__name')).map((n) => n.textContent?.trim())).toEqual(['a', 'b', 'c', 'd', 'e']);
    expect(text(el, '.today__action--pick')).toContain('· 1');
  });

  it('coche, décoche et retire sans toucher au backlog', () => {
    store.addNewTaskToToday('a');
    store.addNewTaskToToday('b');
    const fixture = create();
    const el: HTMLElement = fixture.nativeElement;
    const box = el.querySelector('input[type="checkbox"]') as HTMLInputElement;
    expect(box.getAttribute('aria-label')).toBe('a');

    box.click();
    fixture.detectChanges();
    expect(text(el, '.ring__text')).toBe('1/2');
    expect(el.querySelectorAll('.today-item--done').length).toBe(1);

    box.click();
    fixture.detectChanges();
    expect(text(el, '.ring__text')).toBe('0/2');

    (el.querySelector('button[aria-label="Retirer « a » de aujourd\'hui"]') as HTMLButtonElement).click();
    fixture.detectChanges();
    expect(Array.from(el.querySelectorAll('.today-item__name')).map((n) => n.textContent?.trim())).toEqual(['b']);
    expect(store.backlog().length).toBe(2);
  });

  it('ouvre le composeur et ajoute la tâche à Today et au Backlog', () => {
    const fixture = create();
    const el: HTMLElement = fixture.nativeElement;
    expect(el.querySelector('.today__composer')).toBeNull();
    (el.querySelector('.today__action--new') as HTMLButtonElement).click();
    fixture.detectChanges();
    const form = el.querySelector('.today__composer') as HTMLFormElement;
    expect(form).not.toBeNull();

    fixture.componentInstance.quickAddName.set('  Acheter du pain ');
    fixture.componentInstance.quickAdd();
    fixture.detectChanges();
    expect(store.backlog().map((i) => i.name)).toEqual(['Acheter du pain']);
    expect(store.today().length).toBe(1);
    expect(el.querySelector('.today__composer')).not.toBeNull();

    fixture.componentInstance.closeComposer();
    fixture.detectChanges();
    expect(el.querySelector('.today__composer')).toBeNull();
  });

  it('ignore un nom vide', () => {
    const fixture = create();
    fixture.componentInstance.quickAddName.set('   ');
    fixture.componentInstance.quickAdd();
    expect(store.backlog().length).toBe(0);
  });

  describe('bulle d\'encouragement', () => {
    const boxes = (el: HTMLElement) => Array.from(el.querySelectorAll('input[type="checkbox"]')) as HTMLInputElement[];
    const bubble = (el: HTMLElement) => el.querySelector('.encourage__bubble');

    it('expose une région aria-live polie présente dès le départ, sans bulle', () => {
      const el: HTMLElement = create().nativeElement;
      const live = el.querySelector('.encourage');
      expect(live?.getAttribute('aria-live')).toBe('polite');
      expect(bubble(el)).toBeNull();
    });

    it('affiche une phrase validée à la coche puis la retire après 1,8 s', fakeAsync(() => {
      ['a', 'b', 'c'].forEach((n) => store.addNewTaskToToday(n));
      const fixture = create();
      const el: HTMLElement = fixture.nativeElement;
      boxes(el)[0].click();
      fixture.detectChanges();
      expect(ENCOURAGEMENTS).toContain(bubble(el)?.textContent?.trim() ?? '');
      expect(bubble(el)?.closest('[aria-live="polite"]')).not.toBeNull();
      tick(1799);
      fixture.detectChanges();
      expect(bubble(el)).not.toBeNull();
      tick(1);
      fixture.detectChanges();
      expect(bubble(el)).toBeNull();
    }));

    it('n\'affiche rien à la décoche et ne déplace pas le focus', fakeAsync(() => {
      store.addNewTaskToToday('a');
      const fixture = create();
      const el: HTMLElement = fixture.nativeElement;
      boxes(el)[0].focus();
      boxes(el)[0].click();
      fixture.detectChanges();
      tick(1800);
      fixture.detectChanges();
      expect(bubble(el)).toBeNull();
      boxes(el)[0].click();
      fixture.detectChanges();
      expect(bubble(el)).toBeNull();
      expect(document.activeElement).toBe(boxes(el)[0]);
    }));

    it('remplace la bulle à une coche rapprochée et relance les 1,8 s', fakeAsync(() => {
      ['a', 'b'].forEach((n) => store.addNewTaskToToday(n));
      const fixture = create();
      const el: HTMLElement = fixture.nativeElement;
      boxes(el)[0].click();
      fixture.detectChanges();
      const first = bubble(el)?.textContent?.trim();
      tick(1000);
      boxes(el)[1].click();
      fixture.detectChanges();
      expect(el.querySelectorAll('.encourage__bubble').length).toBe(1);
      expect(bubble(el)?.textContent?.trim()).not.toBe(first);
      tick(1799);
      fixture.detectChanges();
      expect(bubble(el)).not.toBeNull();
      tick(1);
      fixture.detectChanges();
      expect(bubble(el)).toBeNull();
    }));

    it('ne répète jamais la même phrase sur dix coches consécutives', fakeAsync(() => {
      store.addNewTaskToToday('a');
      const fixture = create();
      const el: HTMLElement = fixture.nativeElement;
      let previous: string | undefined;
      for (let i = 0; i < 10; i++) {
        boxes(el)[0].click(); // coche
        fixture.detectChanges();
        const phrase = bubble(el)?.textContent?.trim();
        expect(phrase).toBeTruthy();
        expect(phrase).not.toBe(previous);
        previous = phrase;
        boxes(el)[0].click(); // décoche
        fixture.detectChanges();
      }
      tick(1800);
    }));
  });
});
