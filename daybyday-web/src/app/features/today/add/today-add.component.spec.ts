import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { TodayAddComponent } from './today-add.component';
import { DayByDayStoreService } from '../../../core/services/day-by-day-store.service';

describe('TodayAddComponent', () => {
  let store: DayByDayStoreService;

  const create = () => {
    const fixture = TestBed.createComponent(TodayAddComponent);
    fixture.detectChanges();
    return fixture;
  };
  const names = (el: HTMLElement) => Array.from(el.querySelectorAll('.pick-row__name')).map((n) => n.textContent?.trim());

  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({ imports: [TodayAddComponent], providers: [provideRouter([])] });
    store = TestBed.inject(DayByDayStoreService);
  });

  afterEach(() => localStorage.clear());

  it('liste les éléments du backlog absents de Today, dans l\'ordre, et les ajoute à la fin de Today', () => {
    const a = store.addTask('A');
    store.addTask('B');
    store.addTask('C');
    store.addToToday(a.id);
    const fixture = create();
    const el: HTMLElement = fixture.nativeElement;
    expect(names(el)).toEqual(['B', 'C']);

    (el.querySelector('button[aria-label="Ajouter « B » à aujourd\'hui"]') as HTMLButtonElement).click();
    fixture.detectChanges();
    expect(names(el)).toEqual(['C']);
    expect(store.today().map((e) => store.getItem(e.itemId)?.name)).toEqual(['A', 'B']);
  });

  it('distingue backlog vide, tout déjà ajouté et recherche sans résultat', () => {
    const fixture = create();
    const note = () => fixture.nativeElement.querySelector('.empty-note').textContent.trim();
    expect(note()).toBe('Votre backlog est vide.');

    const item = store.addTask('A');
    store.addToToday(item.id);
    fixture.componentInstance.query.set('');
    fixture.detectChanges();
    expect(note()).toBe('Tout est déjà dans Today.');

    fixture.componentInstance.query.set('zzz');
    fixture.detectChanges();
    expect(note()).toBe('Aucun résultat.');
  });
});
