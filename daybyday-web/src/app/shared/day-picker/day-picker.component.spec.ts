import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { DayPickerComponent } from './day-picker.component';

@Component({ imports: [DayPickerComponent], template: '<app-day-picker [(value)]="days" />' })
class HostComponent {
  days = signal<number[]>([]);
}

describe('DayPickerComponent', () => {
  it('affiche sept pastilles nommées, lundi en premier, et bascule les jours', () => {
    const fixture = TestBed.createComponent(HostComponent);
    fixture.detectChanges();
    const buttons = Array.from<HTMLButtonElement>(fixture.nativeElement.querySelectorAll('.day-picker__btn'));
    expect(buttons.map((b) => b.getAttribute('aria-label'))).toEqual(['lundi', 'mardi', 'mercredi', 'jeudi', 'vendredi', 'samedi', 'dimanche']);

    buttons[0].click();
    buttons[6].click();
    fixture.detectChanges();
    expect(fixture.componentInstance.days()).toEqual([1, 0]);
    expect(buttons[0].getAttribute('aria-pressed')).toBe('true');

    buttons[0].click();
    fixture.detectChanges();
    expect(fixture.componentInstance.days()).toEqual([0]);
  });
});
