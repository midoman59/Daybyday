import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { ItemEditComponent } from './item-edit.component';
import { DayByDayStoreService } from '../../../core/services/day-by-day-store.service';

describe('ItemEditComponent', () => {
  let store: DayByDayStoreService;

  const create = () => {
    const fixture = TestBed.createComponent(ItemEditComponent);
    fixture.detectChanges();
    return fixture;
  };
  const saveButton = (el: HTMLElement) => el.querySelector('.edit__actions button') as HTMLButtonElement;

  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({ imports: [ItemEditComponent], providers: [provideRouter([])] });
    store = TestBed.inject(DayByDayStoreService);
  });

  afterEach(() => localStorage.clear());

  it('propose la bascule Tâche/Habitude et masque les jours pour une tâche', () => {
    const el: HTMLElement = create().nativeElement;
    const labels = Array.from(el.querySelectorAll('.pill-group button')).map((b) => b.textContent?.trim());
    expect(labels).toEqual(['Tâche', 'Habitude']);
    expect(el.querySelector('app-day-picker')).toBeNull();
  });

  it('désactive Enregistrer pour une habitude sans jour puis l\'active', () => {
    const fixture = create();
    const el: HTMLElement = fixture.nativeElement;
    fixture.componentInstance.type.set('habit');
    fixture.componentInstance.name.set('Sport');
    fixture.detectChanges();
    expect(el.querySelectorAll('.day-picker__btn').length).toBe(7);
    expect(saveButton(el).disabled).toBeTrue();

    (el.querySelector('.day-picker__btn') as HTMLButtonElement).click();
    fixture.detectChanges();
    expect(saveButton(el).disabled).toBeFalse();
  });

  it('enregistre une habitude puis revient au backlog', () => {
    const fixture = create();
    const navigate = spyOn(TestBed.inject(Router), 'navigate').and.resolveTo(true);
    const c = fixture.componentInstance;
    c.type.set('habit');
    c.name.set('Sport');
    c.daysOfWeek.set([3, 1]);
    c.save();
    expect(store.backlog()[0]).toEqual(jasmine.objectContaining({ type: 'habit', name: 'Sport', daysOfWeek: [1, 3] }));
    expect(navigate).toHaveBeenCalledWith(['/backlog']);
  });

  it('refuse un nom vide', () => {
    const fixture = create();
    fixture.componentInstance.name.set('  ');
    fixture.detectChanges();
    expect(saveButton(fixture.nativeElement).disabled).toBeTrue();
  });
});
