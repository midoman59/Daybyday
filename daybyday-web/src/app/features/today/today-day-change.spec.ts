import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { LucideAngularModule } from 'lucide-angular';
import { TodayComponent } from './today.component';
import { DayByDayStoreService } from '../../core/services/day-by-day-store.service';
import { DAYBYDAY_CLOCK } from '../../core/services/clock';
import { V2_KEY } from '../../core/services/journal-storage';

// E03-REQ-33 : Today suit la date de Paris sans action de l'utilisateur ; le bandeau de la veille disparaît.
describe('TodayComponent : changement de jour', () => {
  let now: number;
  const names = (el: HTMLElement) => Array.from(el.querySelectorAll('.today-item__name')).map((n) => n.textContent?.trim());

  beforeEach(() => {
    localStorage.clear();
    now = Date.parse('2026-12-07T10:00:00Z'); // lundi
    localStorage.setItem(
      V2_KEY,
      JSON.stringify({
        version: 2,
        items: [
          { id: 'h1', type: 'habit', name: 'Sport', daysOfWeek: [1], createdAt: '2026-11-01T08:00:00.000Z', updatedAt: 1, deviceId: 'd' },
          { id: 'h2', type: 'habit', name: 'Lire', daysOfWeek: [2], createdAt: '2026-11-01T08:00:00.000Z', updatedAt: 1, deviceId: 'd' },
          { id: 't1', type: 'task', name: 'Pain', createdAt: '2026-11-01T08:00:00.000Z', updatedAt: 1, deviceId: 'd' },
        ],
        entries: [],
      }),
    );
    TestBed.configureTestingModule({
      imports: [TodayComponent],
      providers: [provideRouter([]), { provide: DAYBYDAY_CLOCK, useValue: { now: () => now } }],
    });
    TestBed.inject(LucideAngularModule);
  });
  afterEach(() => localStorage.clear());

  it('affiche les lignes et la date du nouveau jour, sans le bandeau de la veille', () => {
    const store = TestBed.inject(DayByDayStoreService);
    const fixture = TestBed.createComponent(TodayComponent);
    fixture.detectChanges();
    const el: HTMLElement = fixture.nativeElement;
    expect(el.querySelector('.today__date')?.textContent?.trim()).toBe('lundi 7 décembre');
    expect(names(el)).toEqual(['Sport']);
    el.querySelector<HTMLInputElement>('.check__input')!.click();
    fixture.detectChanges();
    expect(el.querySelector('.today__banner')).not.toBeNull();

    now = Date.parse('2026-12-07T23:00:00Z'); // minuit de Paris
    store.refreshDay();
    fixture.detectChanges();
    expect(el.querySelector('.today__date')?.textContent?.trim()).toBe('mardi 8 décembre');
    expect(names(el)).toEqual(['Lire']);
    expect(el.querySelector('.today__banner')).toBeNull();
    expect(el.querySelector('.today__bubble, .bubble')).toBeNull();
    expect(el.querySelector('.ring__text')?.textContent?.trim()).toBe('0/1');
  });
});
