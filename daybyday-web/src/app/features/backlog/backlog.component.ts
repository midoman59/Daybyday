import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { MatButtonModule } from '@angular/material/button';
import { LucideAngularModule, ArrowLeft, Plus, Search, Repeat, Circle, Pencil, Trash2 } from 'lucide-angular';
import { DayByDayStoreService } from '../../core/services/day-by-day-store.service';
import { Item } from '../../core/models/item.model';

const WEEKDAY_LABELS = ['dim', 'lun', 'mar', 'mer', 'jeu', 'ven', 'sam'];

@Component({
  selector: 'app-backlog',
  imports: [FormsModule, RouterLink, MatButtonModule, LucideAngularModule],
  templateUrl: './backlog.component.html',
  styleUrl: './backlog.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class BacklogComponent {
  protected readonly icons = { ArrowLeft, Plus, Search, Repeat, Circle, Pencil, Trash2 };
  private readonly store = inject(DayByDayStoreService);

  readonly query = signal('');

  readonly items = computed<Item[]>(() => {
    const q = this.query().trim().toLowerCase();
    const all = this.store.backlog();
    return q ? all.filter((item) => item.name.toLowerCase().includes(q)) : all;
  });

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
