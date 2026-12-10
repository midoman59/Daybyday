import { InjectionToken } from '@angular/core';

/** Horloge injectable : les tests fixent l'instant. */
export interface Clock {
  now(): number;
}

export const DAYBYDAY_CLOCK = new InjectionToken<Clock>('DAYBYDAY_CLOCK', {
  providedIn: 'root',
  factory: () => ({ now: () => Date.now() }),
});
