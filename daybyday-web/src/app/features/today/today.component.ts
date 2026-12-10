import { ChangeDetectionStrategy, Component, ElementRef, OnDestroy, computed, effect, inject, signal, untracked, viewChild } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { LucideAngularModule, Settings, Plus, ListPlus, Repeat, X, Check, PartyPopper } from 'lucide-angular';
import { DayByDayStoreService } from '../../core/services/day-by-day-store.service';
import { Item } from '../../core/models/item.model';
import { CELEBRATION_DURATION_MS, CONFETTI } from './celebration';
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
  protected readonly icons = { Settings, Plus, ListPlus, Repeat, X, Check, PartyPopper };
  protected readonly ringRadius = RING_RADIUS;
  protected readonly ringCircumference = RING_CIRCUMFERENCE;
  private readonly store = inject(DayByDayStoreService);
  private readonly composerInput = viewChild<ElementRef<HTMLInputElement>>('composerInput');

  private static readonly dateFormat = new Intl.DateTimeFormat('fr-FR', { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'Europe/Paris' });
  /** Date de Paris affichée ; suit le changement de jour (E03-REQ-33). */
  readonly dateLabel = computed(() => {
    const [y, m, d] = this.store.todayKey().split('-').map(Number);
    return TodayComponent.dateFormat.format(new Date(Date.UTC(y, m - 1, d, 12)));
  });
  readonly quickAddName = signal('');
  readonly composerOpen = signal(false);
  /** Phrase de la bulle d'encouragement, `null` quand elle est retirée. */
  readonly bubble = signal<string | null>(null);
  /** Vrai pendant ~3 s après la coche de la dernière case (E02-REQ-11) ; l'affichage dépend aussi de `allDone`. */
  private readonly celebrating = signal(false);
  private celebrationTimer: ReturnType<typeof setTimeout> | undefined;
  private readonly reducedMotion =
    typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
  protected readonly confetti = CONFETTI;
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

  /** Bandeau « Journée terminée » : au moins une case et toutes cochées (E02-REQ-10), même après rechargement. */
  readonly allDone = computed(() => this.total() > 0 && this.doneCount() === this.total());
  /** Confettis : seulement juste après la coche de la dernière case, jamais avec mouvement réduit (INV-5). */
  readonly showConfetti = computed(() => this.celebrating() && this.allDone() && !this.reducedMotion);

  /** Éléments du backlog encore ajoutables à Today. */
  readonly pickableCount = computed(() => {
    const todayIds = new Set(this.store.today().map((entry) => entry.itemId));
    return this.store.backlog().filter((item) => !todayIds.has(item.id)).length;
  });

  constructor() {
    // Nouvelle date : la bulle et les confettis de la veille s'arrêtent, le bandeau suit les lignes (E03-REQ-33).
    let shownDay = this.store.todayKey();
    effect(() => {
      const day = this.store.todayKey();
      if (day !== shownDay) {
        shownDay = day;
        untracked(() => {
          clearTimeout(this.bubbleTimer);
          this.bubble.set(null);
          this.stopCelebration();
        });
      }
    });
    // Décocher (ou ajouter une case) retire le bandeau : les confettis s'arrêtent aussi (E02-REQ-13).
    effect(() => {
      if (!this.allDone()) {
        this.stopCelebration();
      }
    });
  }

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
      if (this.allDone()) {
        this.startCelebration();
      }
    }
  }

  ngOnDestroy(): void {
    clearTimeout(this.bubbleTimer);
    clearTimeout(this.celebrationTimer);
  }

  /** Lance (ou relance) la pluie de confettis ~3 s ; sans effet visible en mouvement réduit. */
  private startCelebration(): void {
    clearTimeout(this.celebrationTimer);
    this.celebrating.set(true);
    this.celebrationTimer = setTimeout(() => this.celebrating.set(false), CELEBRATION_DURATION_MS);
  }

  private stopCelebration(): void {
    clearTimeout(this.celebrationTimer);
    this.celebrating.set(false);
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
