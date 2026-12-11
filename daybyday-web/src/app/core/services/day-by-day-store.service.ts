import { DestroyRef, Injectable, NgZone, computed, inject, signal } from '@angular/core';
import { DayEntry, HabitItem, Item, JournalData, TaskItem, TodayEntry } from '../models/item.model';
import type { DayCount } from './suivi';
import { DAYBYDAY_CLOCK } from './clock';
import { isPurgeUnsafe, purgeJournal } from './journal-purge';
import { DEVICE_KEY, V1_KEY, V2_CORRUPT_KEY, V2_KEY, entryKey, newId, parseJournal } from './journal-storage';
import { nextDateKey, parisDateKey, startOfParisDay, weekdayOfDateKey } from './paris-date';
import { migrateV1 } from './v1-migration';

const AUTO_DEVICE = 'auto';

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
  private readonly destroyRef = inject(DestroyRef);
  private readonly zone = inject(NgZone);
  /** Dernier texte de `daybyday.v2` lu ou écrit par ce store, pour détecter une écriture d'un autre onglet. */
  private lastRaw: string | null = null;
  private watching = false;
  private dayTimer: ReturnType<typeof setTimeout> | undefined;

  /** Date de Paris (YYYY-MM-DD) que l'app affiche ; rafraîchie par `refreshDay` et par chaque action. */
  readonly todayKey = this.todayKeySignal.asReadonly();

  /** Éléments non supprimés, dans l'ordre de création, sans tri. */
  private readonly liveItems = computed(() => this.itemsSignal().filter((i) => i.deletedAt === undefined));

  /**
   * Backlog calculé depuis le journal, rien n'est exécuté au changement de jour (AD-3) : les éléments non supprimés, dans
   * l'ordre de création (E03-REQ-25), sauf les Tasks cochées un jour avant aujourd'hui (E03-REQ-34, 36, 37) ; les Habits restent (E03-REQ-35).
   */
  readonly backlog = computed(() => {
    const today = this.todayKeySignal();
    const doneBefore = new Set<string>();
    for (const e of this.entriesSignal()) {
      if (e.done && e.deletedAt === undefined && e.date < today) {
        doneBefore.add(e.itemId);
      }
    }
    return this.liveItems().filter((i) => i.type === 'habit' || !doneBefore.has(i.id));
  });

  /** Today du jour de Paris : entrées non supprimées d'éléments vivants, habitudes automatiques puis ajouts (E03-REQ-14 à 16). */
  readonly today = computed<TodayEntry[]>(() => {
    const date = this.todayKeySignal();
    const order = new Map(this.itemsSignal().map((item, index) => [item.id, index]));
    const alive = new Set(this.liveItems().map((i) => i.id));
    return this.entriesSignal()
      .filter((e) => e.date === date && e.deletedAt === undefined && alive.has(e.itemId))
      .sort((a, b) =>
        a.added !== b.added ? (a.added ? 1 : -1) : a.added ? a.addedAt - b.addedAt : (order.get(a.itemId) ?? 0) - (order.get(b.itemId) ?? 0),
      )
      .map((e) => ({ itemId: e.itemId, done: e.done }));
  });

  /**
   * Lecture seule pour le Suivi (E04-REQ-06 à 11, 25, 26) : par date, les entrées non supprimées et, parmi elles, les cochées.
   * Un jour passé compte toutes ses entrées non supprimées, même si leur élément a été supprimé depuis (E04-REQ-10) ;
   * le jour courant ne compte que celles d'éléments vivants, comme les lignes de Today (E04-REQ-11). Un seul passage sur le
   * journal, recalculé à chaque changement ; n'écrit rien.
   */
  readonly dayCounts = computed<ReadonlyMap<string, DayCount>>(() => {
    const today = this.todayKeySignal();
    const alive = new Set(this.liveItems().map((i) => i.id));
    const counts = new Map<string, DayCount>();
    for (const e of this.entriesSignal()) {
      if (e.deletedAt !== undefined || (e.date === today && !alive.has(e.itemId))) {
        continue;
      }
      const count = counts.get(e.date);
      if (count) {
        count.total += 1;
        count.done += e.done ? 1 : 0;
      } else {
        counts.set(e.date, { total: 1, done: e.done ? 1 : 0 });
      }
    }
    return counts;
  });

  constructor() {
    this.deviceId = this.loadDeviceId();
    this.todayKeySignal.set(parisDateKey(this.clock.now()));
    this.load();
    const purged = this.purgeOld();
    if (this.ensureHabitEntries() || purged) {
      this.persist(); // premier lancement du jour : habitudes du jour (E03-REQ-26) et purge d'un an (E03-REQ-38 à 40)
    }
    if (typeof window !== 'undefined') {
      const onStorage = (event: StorageEvent) => {
        if (event.key === V2_KEY) {
          this.syncFromStorage();
        }
      };
      window.addEventListener('storage', onStorage);
      this.destroyRef.onDestroy(() => window.removeEventListener('storage', onStorage));
    }
  }

  getItem(id: string): Item | undefined {
    return this.liveItems().find((i) => i.id === id);
  }

  /**
   * Met la date de Paris à jour et crée les habitudes du jour manquantes (E03-REQ-26 à 33). Ne modifie ni ne supprime rien
   * d'existant ; sans effet (et sans écriture) quand tout est déjà là.
   */
  refreshDay(): void {
    this.syncFromStorage();
    const key = parisDateKey(this.clock.now());
    let purged = false;
    if (key !== this.todayKeySignal()) {
      this.todayKeySignal.set(key);
      purged = this.purgeOld(); // app restée ouverte : la purge suit aussi le changement de jour
    }
    if (this.ensureHabitEntries() || purged) {
      this.persist();
    }
  }

  /**
   * Purge d'un an (E03-REQ-38 à 40), en mémoire ; le `persist` suit. Sans effet visible : le Backlog et Today sont
   * les mêmes avant et après (la Task cochée il y a plus d'un an part avec son entrée). Sautée si le journal est
   * resté inactif plus d'un mois (garde-fou d'horloge) ; reprend à l'ouverture suivante.
   */
  private purgeOld(): boolean {
    const data: JournalData = { version: 2, items: this.itemsSignal(), entries: this.entriesSignal() };
    const today = this.todayKeySignal();
    if (isPurgeUnsafe(data, today)) {
      return false;
    }
    const result = purgeJournal(data, today);
    if (!result.changed) {
      return false;
    }
    this.itemsSignal.set(result.data.items);
    this.entriesSignal.set(result.data.entries);
    return true;
  }

  /**
   * Suit le changement de jour pendant que l'app reste ouverte (E03-REQ-33) : retour au premier plan et minuit de Paris.
   * À appeler une fois, au démarrage de l'app.
   */
  watchDayChange(): void {
    if (this.watching || typeof document === 'undefined' || typeof window === 'undefined') {
      return;
    }
    this.watching = true;
    const onShow = () => {
      if (document.visibilityState !== 'hidden') {
        this.refreshDay();
        this.armDayTimer();
      }
    };
    document.addEventListener('visibilitychange', onShow);
    window.addEventListener('pageshow', onShow);
    this.destroyRef.onDestroy(() => {
      document.removeEventListener('visibilitychange', onShow);
      window.removeEventListener('pageshow', onShow);
      clearTimeout(this.dayTimer);
    });
    this.armDayTimer();
  }

  /** Minuteur sur le prochain minuit de Paris ; borné pour survivre à une veille, ré-armé à chaque tir (tir en avance compris). */
  private armDayTimer(): void {
    clearTimeout(this.dayTimer);
    const untilMidnight = startOfParisDay(nextDateKey(parisDateKey(this.clock.now()))) - this.clock.now();
    const delay = Math.min(Math.max(untilMidnight + 250, 250), 12 * 3_600_000);
    // Hors de la zone : un minuteur de plusieurs heures ne doit pas empêcher l'app d'être « stable » (service worker).
    this.zone.runOutsideAngular(() => {
      this.dayTimer = setTimeout(() => {
        this.zone.run(() => this.refreshDay());
        this.armDayTimer();
      }, delay);
    });
  }

  /**
   * Crée l'entrée du jour de chaque habitude vivante prévue ce jour de la semaine qui n'a AUCUNE entrée à cette clé,
   * marqueur de suppression compris (E03-REQ-26, 30). Contenu identique sur tout appareil : non cochée, non ajoutée,
   * `updatedAt` au début du jour de Paris, `deviceId` constant : toute action de l'utilisateur l'emporte (E03-REQ-27, 29).
   * Jamais pour un jour passé : rien n'est rattrapé, et rien n'est créé si le journal contient déjà un jour futur (horloge
   * reculée) (E03-REQ-31). Retourne vrai si quelque chose a été créé.
   */
  private ensureHabitEntries(): boolean {
    const date = this.todayKeySignal();
    const entries = this.entriesSignal();
    if (entries.some((e) => e.date > date)) {
      return false;
    }
    const weekday = weekdayOfDateKey(date);
    const known = new Set(entries.filter((e) => e.date === date).map((e) => e.itemId));
    const updatedAt = startOfParisDay(date);
    const created: DayEntry[] = this.liveItems()
      .filter((i) => i.type === 'habit' && i.daysOfWeek.includes(weekday) && !known.has(i.id))
      .map((i) => ({ date, itemId: i.id, done: false, added: false, addedAt: 0, updatedAt, deviceId: AUTO_DEVICE }));
    if (created.length === 0) {
      return false;
    }
    this.entriesSignal.set([...entries, ...created]);
    return true;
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
    this.refreshDay();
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
