import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { BacklogComponent } from './backlog.component';
import { DayByDayStoreService } from '../../core/services/day-by-day-store.service';

describe('BacklogComponent', () => {
  let store: DayByDayStoreService;

  const create = () => {
    const fixture = TestBed.createComponent(BacklogComponent);
    fixture.detectChanges();
    return fixture;
  };
  const names = (el: HTMLElement) => Array.from(el.querySelectorAll('.backlog-row__name')).map((n) => n.textContent?.trim());

  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({ imports: [BacklogComponent], providers: [provideRouter([])] });
    store = TestBed.inject(DayByDayStoreService);
  });

  afterEach(() => localStorage.clear());

  it('affiche le message de backlog vide', () => {
    const el: HTMLElement = create().nativeElement;
    expect(el.querySelector('.empty-note')?.textContent).toContain('Votre backlog est vide');
  });

  it('filtre par recherche sans changer l\'ordre', () => {
    ['Dentiste', 'Appeler', 'Rendez-vous dentiste 2'].forEach((n) => store.addTask(n));
    const fixture = create();
    fixture.componentInstance.query.set('den');
    fixture.detectChanges();
    expect(names(fixture.nativeElement)).toEqual(['Dentiste', 'Rendez-vous dentiste 2']);
    fixture.componentInstance.query.set('zzz');
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('.empty-note').textContent).toContain('Aucun résultat');
  });

  it('filtre Tâches/Habitudes, un second appui revient à tout', () => {
    store.addTask('T1');
    store.addHabit('H1', [1]);
    store.addTask('T2');
    const fixture = create();
    const el: HTMLElement = fixture.nativeElement;
    const [tasks, habits] = Array.from(el.querySelectorAll<HTMLButtonElement>('.backlog__filters button'));

    habits.click();
    fixture.detectChanges();
    expect(names(el)).toEqual(['H1']);
    expect(habits.getAttribute('aria-pressed')).toBe('true');

    tasks.click();
    fixture.detectChanges();
    expect(names(el)).toEqual(['T1', 'T2']);

    tasks.click();
    fixture.detectChanges();
    expect(names(el)).toEqual(['T1', 'H1', 'T2']);
    expect(store.backlog().length).toBe(3);
  });

  it('supprime seulement après confirmation', () => {
    store.addTask('A');
    const fixture = create();
    const confirmSpy = spyOn(window, 'confirm').and.returnValues(false, true);
    const del = () => (fixture.nativeElement.querySelector('button[aria-label="Supprimer « A »"]') as HTMLButtonElement).click();
    expect(fixture.nativeElement.querySelector('a[aria-label="Modifier « A »"]')).not.toBeNull();

    del();
    expect(store.backlog().length).toBe(1);
    del();
    expect(store.backlog().length).toBe(0);
    expect(confirmSpy).toHaveBeenCalledTimes(2);
  });
});
