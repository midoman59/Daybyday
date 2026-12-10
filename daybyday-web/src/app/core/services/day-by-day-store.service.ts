import { DestroyRef, Injectable, computed, inject, signal } from '@angular/core';
import { DayEntry, HabitItem, Item, JournalData, TaskItem, TodayEntry } from '../models/item.model';
import { DAYBYDAY_CLOCK } from './clock';
import { DEVICE_KEY, V1_KEY, V2_CORRUPT_KEY, V2_KEY, entryKey, newId, parseJournal } from './journal-storage';
import { parisDateKey, weekdayOfDateKey } from './paris-date';
import { migrateV1 } from './v1-migration';

/**
 * Store local-d'abord (AD-1) sur un journal par jour (AD-3) : éléments datés + entrées `(date, itemId)`,
 * dans `daybyday.v2`. Chaque action s'applique en mémoire puis s'écrit d'un bloc ; rien n'utilise le réseau.
 * `daybyday.state` (V1) n'est jamais écrit.
 */
@Injectable({ providedIn: 'root' })
export class DayByDayStoreService {
  private readonly clock = inject(DAYBYDAY_CLOCK);
  private readonly itemsSignal = signal<Item[]>([]);
  private readonly entriesSignal = signal<DayEntry[]>([]);
  private readonly todayKeySignal = signal('');
  private deviceId = '';
  /** Dernier texte de `daybyday.v2` lu ou écrit par ce store, pour détecter une écriture d'un autre onglet. */
  private lastRaw: string | null = null;

  /** Éléments non supprimés, dans l'ordre de création, sans tri (E03-REQ-25). */
  readonly backlog = computed(() => this.itemsSignal().filter((i) => i.deletedAt === undefined));

  /** Today du jour de Paris : entrées non supprimées d'éléments vivants, habitudes automatiques puis ajouts (E03-REQ-14 à 16). */
  readonly today = computed<TodayEntry[]>(() => {
    const date = this.todayKeySignal();
    const order = new Map(this.itemsSignal().map((item, index) => [item.id, index]));
    const alive = new Set(this.backlog().map((i) => i.id));
    return this.entriesSignal()
      .filter((e) => e.date === date && e.deletedAt === undefined && alive.has(e.itemId))
      .sort((a, b) =>
        a.added !== b.added ? (a.added ? 1 : -1) : a.added ? a.addedAt - b.addedAt : (order.get(a.itemId) ?? 0) - (order.get(b.itemId) ?? 0),
      )
      .map((e) => ({ itemId: e.itemId, done: e.done }));
  });

  constructor() {
    this.deviceId = this.loadDeviceId();
    this.todayKeySignal.set(parisDateKey(this.clock.now()));
    this.load();
    if (typeof window !== 'undefined') {
      const onStorage = (event: StorageEvent) => {
        if (event.key === V2_KEY) {
          this.syncFromStorage();
        }
      };
      window.addEventListener('storage', onStorage);
      inject(DestroyRef).onDestroy(() => window.removeEventListener('storage', onStorage));
    }
  }

  getItem(id: string): Item | undefined {
    return this.backlog().find((i) => i.id === id);
  }

  addTask(name: string): TaskItem {
    this.beginAction();
    const item = this.createTask(name);
    this.persist();
    return item;
  }

  addHabit(name: string, daysOfWeek: number[]): HabitItem {
    this.beginAction();
    const now = this.clock.now();
    const sorted = [...daysOfWeek].sort((a, b) => a - b);
    const item: HabitItem = {
      id: newId(),
      type: 'habit',
      name: name.trim(),
      daysOfWeek: sorted,
      createdAt: new Date(now).toISOString(),
      updatedAt: now,
      deviceId: this.deviceId,
    };
    this.itemsSignal.update((list) => [...list, item]);
    // Prévue aujourd'hui : elle rejoint Today tout de suite (E03-REQ-23).
    if (sorted.includes(weekdayOfDateKey(this.todayKeySignal()))) {
      this.putInToday(item.id);
    }
    this.persist();
    return item;
  }

  /** Crée une Task, l'ajoute au Backlog et à Today. */
  addNewTaskToToday(name: string): void {
    this.beginAction();
    const item = this.createTask(name);
    this.putInToday(item.id);
    this.persist();
  }

  addToToday(itemId: string): void {
    this.beginAction();
    if (this.putInToday(itemId)) {
      this.persist();
    }
  }

  removeFromToday(itemId: string): void {
    this.beginAction();
    if (this.dropFromToday(itemId)) {
      this.persist();
    }
  }

  toggleDone(itemId: string): void {
    this.beginAction();
    const entry = this.liveEntry(itemId);
    if (!entry) {
      return;
    }
    this.replaceEntry({ ...entry, done: !entry.done, ...this.stamp() });
    this.persist();
  }

  /** Suppression depuis le Backlog : l'élément et l'entrée d'aujourd'hui sont marqués, l'historique reste (E03-REQ-21, 22). */
  deleteItem(itemId: string): void {
    this.beginAction();
    const item = this.getItem(itemId);
    if (!item) {
      return;
    }
    const stamp = this.stamp();
    this.itemsSignal.update((list) => list.map((i) => (i.id === itemId ? { ...i, ...stamp, deletedAt: stamp.updatedAt } : i)));
    this.dropFromToday(itemId);
    this.persist();
  }

  updateTaskName(id: string, name: string): void {
    this.beginAction();
    if (this.getItem(id)?.type !== 'task') {
      return;
    }
    const stamp = this.stamp();
    this.itemsSignal.update((list) => list.map((i) => (i.id === id ? { ...i, name: name.trim(), ...stamp } : i)));
    this.persist();
  }

  updateHabit(id: string, name: string, daysOfWeek: number[]): void {
    this.beginAction();
    if (this.getItem(id)?.type !== 'habit') {
      return;
    }
    const sorted = [...daysOfWeek].sort((a, b) => a - b);
    const stamp = this.stamp();
    this.itemsSignal.update((list) =>
      list.map((i) => (i.id === id && i.type === 'habit' ? { ...i, name: name.trim(), daysOfWeek: sorted, ...stamp } : i)),
    );
    if (!sorted.includes(weekdayOfDateKey(this.todayKeySignal()))) {
      this.dropFromToday(id); // jour d'aujourd'hui retiré (E03-REQ-24)
    } else if (!this.liveEntry(id)) {
      this.putInToday(id); // comme la V1 : jour prévu sans ligne, elle rejoint Today
    }
    this.persist();
  }

  // --- écritures en mémoire (le `persist` suit toujours) ---

  private stamp(): { updatedAt: number; deviceId: string } {
    return { updatedAt: this.clock.now(), deviceId: this.deviceId };
  }

  private createTask(name: string): TaskItem {
    const now = this.clock.now();
    const item: TaskItem = {
      id: newId(),
      type: 'task',
      name: name.trim(),
      createdAt: new Date(now).toISOString(),
      updatedAt: now,
      deviceId: this.deviceId,
    };
    this.itemsSignal.update((list) => [...list, item]);
    return item;
  }

  private liveEntry(itemId: string): DayEntry | undefined {
    const date = this.todayKeySignal();
    return this.entriesSignal().find((e) => e.date === date && e.itemId === itemId && e.deletedAt === undefined);
  }

  private replaceEntry(next: DayEntry): void {
    const key = entryKey(next.date, next.itemId);
    this.entriesSignal.update((list) =>
      list.some((e) => entryKey(e.date, e.itemId) === key)
        ? list.map((e) => (entryKey(e.date, e.itemId) === key ? next : e))
        : [...list, next],
    );
  }

  /** Ajoute `itemId` en fin de Today ; sans effet si l'élément est absent ou a déjà une ligne (E03-REQ-17, 18). */
  private putInToday(itemId: string): boolean {
    if (!this.getItem(itemId) || this.liveEntry(itemId)) {
      return false;
    }
    const date = this.todayKeySignal();
    const stamp = this.stamp();
    const lastRank = this.entriesSignal().reduce((max, e) => (e.date === date ? Math.max(max, e.addedAt) : max), 0);
    // Strictement croissant, même si deux ajouts tombent dans la même milliseconde ou si l'horloge recule.
    const addedAt = Math.max(stamp.updatedAt, lastRank + 1);
    // Même clé qu'une ligne retirée : on la relève (deletedAt effacé, updatedAt neuf), pas de doublon.
    this.replaceEntry({ date, itemId, done: false, added: true, addedAt, ...stamp });
    return true;
  }

  private dropFromToday(itemId: string): boolean {
    const entry = this.liveEntry(itemId);
    if (!entry) {
      return false;
    }
    const stamp = this.stamp();
    this.replaceEntry({ ...entry, ...stamp, deletedAt: stamp.updatedAt });
    return true;
  }

  // --- stockage ---

  /** Avant toute action : date de Paris à jour et prise en compte d'une écriture d'un autre onglet. */
  private beginAction(): void {
    this.syncFromStorage();
    this.todayKeySignal.set(parisDateKey(this.clock.now()));
  }

  private syncFromStorage(): void {
    const raw = this.read(V2_KEY);
    if (raw === null || raw === this.lastRaw) {
      return;
    }
    const data = parseJournal(raw);
    if (data) {
      this.apply(data, raw);
    }
  }

  private apply(data: JournalData, raw: string): void {
    this.itemsSignal.set(data.items);
    this.entriesSignal.set(data.entries);
    this.lastRaw = raw;
  }

  private persist(): void {
    const raw = JSON.stringify({ version: 2, items: this.itemsSignal(), entries: this.entriesSignal() } satisfies JournalData);
    this.protectUnreadableV2();
    try {
      localStorage.setItem(V2_KEY, raw);
      this.lastRaw = raw;
    } catch (error) {
      // Quota ou stockage refusé : l'état reste en mémoire, la prochaine action retente (E03-REQ-13).
      console.error('DayByDay : écriture du journal impossible', error);
    }
  }

  /** Un `daybyday.v2` illisible est copié une fois avant d'être remplacé. */
  private protectUnreadableV2(): void {
    const raw = this.read(V2_KEY);
    if (raw !== null && raw !== this.lastRaw && parseJournal(raw) === null && this.read(V2_CORRUPT_KEY) === null) {
      try {
        localStorage.setItem(V2_CORRUPT_KEY, raw);
      } catch {
        // rien de plus à sauver
      }
    }
  }

  private read(key: string): string | null {
    try {
      return localStorage.getItem(key);
    } catch {
      return null;
    }
  }

  private loadDeviceId(): string {
    const existing = this.read(DEVICE_KEY);
    if (existing) {
      return existing;
    }
    const id = newId();
    try {
      localStorage.setItem(DEVICE_KEY, id);
    } catch {
      return id; // régénéré au prochain lancement
    }
    return this.read(DEVICE_KEY) ?? id; // un autre onglet a pu écrire en même temps : la clé fait foi
  }

  /** V2 si lisible ; sinon migration de la V1 (E03-REQ-06 à 13) ; sinon journal vide. */
  private load(): void {
    const rawV2 = this.read(V2_KEY);
    if (rawV2 !== null) {
      const data = parseJournal(rawV2);
      if (data) {
        this.apply(data, rawV2);
        return; // E03-REQ-11 : V1 ignoré, V2 intact
      }
      this.protectUnreadableV2(); // illisible : copié puis traité comme absent
    }

    const result = migrateV1(this.read(V1_KEY), { deviceId: this.deviceId, todayKey: this.todayKeySignal() });
    if (result.kind !== 'migrated') {
      return; // aucun V1 utilisable : journal vide, rien n'est écrit avant la première action
    }
    this.itemsSignal.set(result.data.items);
    this.entriesSignal.set(result.data.entries);
    // Un autre onglet a pu migrer entre-temps : son V2 fait foi.
    const concurrent = this.read(V2_KEY);
    const concurrentData = concurrent !== null && concurrent !== rawV2 ? parseJournal(concurrent) : null;
    if (concurrent !== null && concurrentData) {
      this.apply(concurrentData, concurrent);
      return;
    }
    this.persist();
  }
}
