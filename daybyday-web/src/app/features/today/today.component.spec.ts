import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { LucideAngularModule } from 'lucide-angular';
import { TodayComponent } from './today.component';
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
});
