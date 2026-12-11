import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { LucideAngularModule, Check, ChevronLeft, ChevronRight } from 'lucide-angular';
import { DayByDayStoreService } from '../../core/services/day-by-day-store.service';
import { shiftDateKey } from '../../core/services/paris-date';
import {
  DAY_INITIALS,
  SuiviCell,
  clampMonthStart,
  clampWeekStart,
  monthCells,
  monthOffset,
  monthStartOf,
  monthTitle,
  oldestMonthStart,
  oldestWeekStart,
  shiftMonth,
  weekCells,
  weekStartOf,
  weekTitle,
} from '../../core/services/suivi';

export type SuiviView = 'week' | 'month';

/**
 * Écran Suivi (E04), vues Semaine et Mois : lecture seule du journal. La période affichée est ancrée sur une date absolue
 * (un lundi, ou le 1er du mois) ; `null` veut dire « la période courante », qui suit donc la date de Paris quand elle change
 * (E04-REQ-24, 37). La vue choisie n'est pas mémorisée : l'écran s'ouvre toujours sur la semaine (E04-REQ-03, 32).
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

  readonly view = signal<SuiviView>('week');
  private readonly viewedWeek = signal<string | null>(null);
  private readonly viewedMonth = signal<string | null>(null);
  private readonly today = this.store.todayKey;
  private readonly currentWeek = computed(() => weekStartOf(this.today()));
  private readonly currentMonth = computed(() => monthStartOf(this.today()));
  /** Lundi de la semaine affichée, toujours dans les bornes (E04-REQ-21, 22), même quand la date du jour avance. */
  private readonly week = computed(() => {
    const viewed = this.viewedWeek();
    return viewed === null ? this.currentWeek() : clampWeekStart(viewed, this.today());
  });
  /** Premier jour du mois affiché, toujours dans les bornes (E04-REQ-34, 35). */
  private readonly month = computed(() => {
    const viewed = this.viewedMonth();
    return viewed === null ? this.currentMonth() : clampMonthStart(viewed, this.today());
  });

  readonly isMonth = computed(() => this.view() === 'month');
  readonly title = computed(() => (this.isMonth() ? monthTitle(this.month()) : weekTitle(this.week(), this.today())));
  readonly cells = computed<SuiviCell[]>(() =>
    this.isMonth() ? monthCells(this.month(), this.today(), this.store.dayCounts()) : weekCells(this.week(), this.today(), this.store.dayCounts()),
  );
  /** Colonne de départ (1 = lundi) de la première case : le mois s'aligne sous L M M J V S D (E04-REQ-31). */
  readonly firstColumn = computed(() => (this.isMonth() ? monthOffset(this.month()) + 1 : 1));
  readonly canPrevious = computed(() =>
    this.isMonth() ? this.month() > oldestMonthStart(this.today()) : this.week() > oldestWeekStart(this.today()),
  );
  readonly canNext = computed(() => (this.isMonth() ? this.month() < this.currentMonth() : this.week() < this.currentWeek()));

  /** Change de vue : la période de la nouvelle vue contenant la date du jour s'affiche (E04-REQ-32). */
  setView(view: SuiviView): void {
    if (view === this.view()) {
      return;
    }
    this.viewedWeek.set(null);
    this.viewedMonth.set(null);
    this.view.set(view);
  }

  previous(): void {
    if (!this.canPrevious()) {
      return;
    }
    if (this.isMonth()) {
      this.showMonth(shiftMonth(this.month(), -1));
    } else {
      this.showWeek(shiftDateKey(this.week(), -7));
    }
  }

  next(): void {
    if (!this.canNext()) {
      return;
    }
    if (this.isMonth()) {
      this.showMonth(shiftMonth(this.month(), 1));
    } else {
      this.showWeek(shiftDateKey(this.week(), 7));
    }
  }

  private showWeek(start: string): void {
    this.viewedWeek.set(start >= this.currentWeek() ? null : start);
  }

  private showMonth(start: string): void {
    this.viewedMonth.set(start >= this.currentMonth() ? null : start);
  }
}
