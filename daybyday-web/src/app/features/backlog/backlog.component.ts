import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { LucideAngularModule, Plus, Search, Repeat, Circle, Pencil, Trash2 } from 'lucide-angular';
import { DayByDayStoreService } from '../../core/services/day-by-day-store.service';
import { Item, ItemType } from '../../core/models/item.model';

const WEEKDAY_LABELS = ['dim', 'lun', 'mar', 'mer', 'jeu', 'ven', 'sam'];

@Component({
  selector: 'app-backlog',
  imports: [FormsModule, RouterLink, LucideAngularModule],
  templateUrl: './backlog.component.html',
  styleUrl: './backlog.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class BacklogComponent {
  protected readonly icons = { Plus, Search, Repeat, Circle, Pencil, Trash2 };
  private readonly store = inject(DayByDayStoreService);

  readonly query = signal('');
  readonly typeFilter = signal<ItemType | null>(null);

  readonly isEmpty = computed(() => this.store.backlog().length === 0);

  // Le filtre et la recherche masquent des éléments, sans jamais changer leur ordre.
  readonly items = computed<Item[]>(() => {
    const q = this.query().trim().toLowerCase();
    const type = this.typeFilter();
    return this.store
      .backlog()
      .filter((item) => !type || item.type === type)
      .filter((item) => !q || item.name.toLowerCase().includes(q));
  });

  toggleFilter(type: ItemType): void {
    this.typeFilter.update((current) => (current === type ? null : type));
  }

  daysLabel(days: number[]): string {
    return [...days]
      .sort((a, b) => a - b)
      .map((d) => WEEKDAY_LABELS[d])
      .join(', ');
  }

  remove(item: Item): void {
    if (!confirm(`Supprimer définitivement "${item.name}" ?`)) {
      return;
    }
    this.store.deleteItem(item.id);
  }
}
