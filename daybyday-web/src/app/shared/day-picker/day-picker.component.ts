import { ChangeDetectionStrategy, Component, model } from '@angular/core';

interface DayOption {
  value: number;
  label: string;
  name: string;
}

// Affichage lundi -> dimanche, valeurs alignées sur Date#getDay() (0 = dimanche).
const DAY_OPTIONS: DayOption[] = [
  { value: 1, label: 'L', name: 'lundi' },
  { value: 2, label: 'M', name: 'mardi' },
  { value: 3, label: 'M', name: 'mercredi' },
  { value: 4, label: 'J', name: 'jeudi' },
  { value: 5, label: 'V', name: 'vendredi' },
  { value: 6, label: 'S', name: 'samedi' },
  { value: 0, label: 'D', name: 'dimanche' },
];

@Component({
  selector: 'app-day-picker',
  templateUrl: './day-picker.component.html',
  styleUrl: './day-picker.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class DayPickerComponent {
  readonly days = DAY_OPTIONS;

  /** Jours sélectionnés (convention Date#getDay() : 0 = dimanche ... 6 = samedi). */
  value = model.required<number[]>();

  isSelected(day: number): boolean {
    return this.value().includes(day);
  }

  toggle(day: number): void {
    this.value.update((list) => (list.includes(day) ? list.filter((d) => d !== day) : [...list, day]));
  }
}
