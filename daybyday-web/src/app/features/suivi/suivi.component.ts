import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { LucideAngularModule, Check, ChevronLeft, ChevronRight } from 'lucide-angular';
import { DayByDayStoreService } from '../../core/services/day-by-day-store.service';
import { shiftDateKey } from '../../core/services/paris-date';
import { DAY_INITIALS, clampWeekStart, oldestWeekStart, weekCells, weekStartOf, weekTitle } from '../../core/services/suivi';

/**
 * Écran Suivi, vue Semaine (E04) : lecture seule du journal. La semaine affichée est ancrée sur un lundi absolu ;
 * `null` veut dire « la semaine courante », qui suit donc la date de Paris quand elle change (E04-REQ-24).
 */
@Component({
  selector: 'app-suivi',
  imports: [LucideAngularModule],
  templateUrl: './suivi.component.html',
  styleUrl: './suivi.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SuiviComponent {
  protected readonly icons = { Check, ChevronLeft, ChevronRight };
  protected readonly initials = DAY_INITIALS;
  private readonly store = inject(DayByDayStoreService);

  private readonly viewed = signal<string | null>(null);
  private readonly today = this.store.todayKey;
  private readonly currentStart = computed(() => weekStartOf(this.today()));
  /** Lundi de la semaine affichée, toujours dans les bornes (E04-REQ-21, 22), même quand la date du jour avance. */
  private readonly start = computed(() => {
    const viewed = this.viewed();
    return viewed === null ? this.currentStart() : clampWeekStart(viewed, this.today());
  });

  readonly title = computed(() => weekTitle(this.start(), this.today()));
  readonly cells = computed(() => weekCells(this.start(), this.today(), this.store.dayCounts()));
  readonly canPrevious = computed(() => this.start() > oldestWeekStart(this.today()));
  readonly canNext = computed(() => this.start() < this.currentStart());

  previous(): void {
    if (this.canPrevious()) {
      this.show(shiftDateKey(this.start(), -7));
    }
  }

  next(): void {
    if (this.canNext()) {
      this.show(shiftDateKey(this.start(), 7));
    }
  }

  private show(start: string): void {
    this.viewed.set(start >= this.currentStart() ? null : start);
  }
}
