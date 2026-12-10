import { ChangeDetectionStrategy, Component, ElementRef, OnDestroy, computed, inject, signal, viewChild } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { LucideAngularModule, Settings, Plus, ListPlus, Repeat, X, Check } from 'lucide-angular';
import { DayByDayStoreService } from '../../core/services/day-by-day-store.service';
import { Item } from '../../core/models/item.model';
import { ENCOURAGEMENT_DURATION_MS, pickEncouragement } from './encouragement';

interface TodayRow {
  itemId: string;
  done: boolean;
  item: Item;
}

const RING_RADIUS = 30;
const RING_CIRCUMFERENCE = 2 * Math.PI * RING_RADIUS;

@Component({
  selector: 'app-today',
  imports: [FormsModule, RouterLink, LucideAngularModule],
  templateUrl: './today.component.html',
  styleUrl: './today.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class TodayComponent implements OnDestroy {
  protected readonly icons = { Settings, Plus, ListPlus, Repeat, X, Check };
  protected readonly ringRadius = RING_RADIUS;
  protected readonly ringCircumference = RING_CIRCUMFERENCE;
  private readonly store = inject(DayByDayStoreService);
  private readonly composerInput = viewChild<ElementRef<HTMLInputElement>>('composerInput');

  readonly dateLabel = new Intl.DateTimeFormat('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' }).format(new Date());
  readonly quickAddName = signal('');
  readonly composerOpen = signal(false);
  /** Phrase de la bulle d'encouragement, `null` quand elle est retirée. */
  readonly bubble = signal<string | null>(null);
  private lastPhrase: string | null = null;
  private bubbleTimer: ReturnType<typeof setTimeout> | undefined;

  readonly rows = computed<TodayRow[]>(() =>
    this.store
      .today()
      .map((entry) => {
        const item = this.store.getItem(entry.itemId);
        return item ? { itemId: entry.itemId, done: entry.done, item } : null;
      })
      .filter((row): row is TodayRow => row !== null),
  );

  readonly total = computed(() => this.rows().length);
  readonly doneCount = computed(() => this.rows().filter((row) => row.done).length);
  readonly ringOffset = computed(() => {
    const total = this.total();
    return total === 0 ? RING_CIRCUMFERENCE : RING_CIRCUMFERENCE * (1 - this.doneCount() / total);
  });

  /** Éléments du backlog encore ajoutables à Today. */
  readonly pickableCount = computed(() => {
    const todayIds = new Set(this.store.today().map((entry) => entry.itemId));
    return this.store.backlog().filter((item) => !todayIds.has(item.id)).length;
  });

  openComposer(): void {
    this.composerOpen.set(true);
    // Le champ n'existe qu'après le rendu : on lui donne le focus au tick suivant.
    setTimeout(() => this.composerInput()?.nativeElement.focus());
  }

  closeComposer(): void {
    this.composerOpen.set(false);
    this.quickAddName.set('');
  }

  quickAdd(): void {
    const name = this.quickAddName().trim();
    if (!name) {
      return;
    }
    this.store.addNewTaskToToday(name);
    this.quickAddName.set('');
  }

  toggleDone(itemId: string): void {
    const wasDone = this.rows().find((row) => row.itemId === itemId)?.done ?? true;
    this.store.toggleDone(itemId);
    if (!wasDone) {
      this.showEncouragement();
    }
  }

  ngOnDestroy(): void {
    clearTimeout(this.bubbleTimer);
  }

  /** Remplace la bulle courante et relance les 1,8 s (E02-REQ-06). */
  private showEncouragement(): void {
    clearTimeout(this.bubbleTimer);
    this.lastPhrase = pickEncouragement(this.lastPhrase);
    this.bubble.set(this.lastPhrase);
    this.bubbleTimer = setTimeout(() => this.bubble.set(null), ENCOURAGEMENT_DURATION_MS);
  }

  remove(itemId: string): void {
    this.store.removeFromToday(itemId);
  }
}
