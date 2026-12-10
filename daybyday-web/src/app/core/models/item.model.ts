export type ItemType = 'task' | 'habit';

/** Champs de datation communs à tout enregistrement du journal (AD-2). */
export interface Stamped {
  /** Dernière modification, en ms UTC. */
  updatedAt: number;
  /** Appareil auteur de la dernière modification. */
  deviceId: string;
  /** Marqueur de suppression (ms UTC) ; l'enregistrement reste stocké. */
  deletedAt?: number;
}

export interface TaskItem extends Stamped {
  id: string;
  type: 'task';
  name: string;
  createdAt: string;
}

export interface HabitItem extends Stamped {
  id: string;
  type: 'habit';
  name: string;
  /** 0 = dimanche ... 6 = samedi (convention JS Date#getDay). */
  daysOfWeek: number[];
  createdAt: string;
}

export type Item = TaskItem | HabitItem;

/** Ligne de Today telle que les écrans la lisent (forme V1 conservée). */
export interface TodayEntry {
  itemId: string;
  done: boolean;
}

/** Entrée du journal, identifiée par (date, itemId) (AD-3). */
export interface DayEntry extends Stamped {
  /** Date civile Europe/Paris, YYYY-MM-DD. */
  date: string;
  itemId: string;
  done: boolean;
  /** Vrai pour ce que l'utilisateur ajoute (ou migré), faux pour une habitude créée automatiquement. */
  added: boolean;
  /** Instant d'ajout (ms) : seul rang de Today pour les entrées `added`, jamais `updatedAt`. */
  addedAt: number;
}

/** Contenu de la clé `daybyday.v2`. `items` est dans l'ordre de création, marqueurs de suppression inclus. */
export interface JournalData {
  version: 2;
  items: Item[];
  entries: DayEntry[];
}

/** Forme de la clé V1 `daybyday.state`, lue uniquement par la migration. */
export interface AppState {
  backlog: Item[];
  today: TodayEntry[];
  /** Dernier jour connu, format YYYY-MM-DD (heure locale V1). */
  currentDayKey: string;
}
