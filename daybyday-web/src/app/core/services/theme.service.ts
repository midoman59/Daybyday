import { DOCUMENT } from '@angular/common';
import { Injectable, effect, inject, signal } from '@angular/core';

export type ThemePreference = 'auto' | 'light' | 'dark';

export const THEME_STORAGE_KEY = 'daybyday.theme';

// Couleur de fond de chaque thème (barre système de la PWA) : mêmes valeurs que les tokens `background`.
const THEME_COLOR = { light: '#f5f6fc', dark: '#0a0c16' } as const;

function isPreference(value: unknown): value is ThemePreference {
  return value === 'auto' || value === 'light' || value === 'dark';
}

@Injectable({ providedIn: 'root' })
export class ThemeService {
  private readonly document = inject(DOCUMENT);
  private readonly systemDark = this.document.defaultView?.matchMedia?.('(prefers-color-scheme: dark)') ?? null;

  private readonly preferenceSignal = signal<ThemePreference>(this.read());
  readonly preference = this.preferenceSignal.asReadonly();

  constructor() {
    effect(() => this.apply(this.preferenceSignal()));
    this.systemDark?.addEventListener('change', () => this.apply(this.preferenceSignal()));
  }

  set(preference: ThemePreference): void {
    this.preferenceSignal.set(preference);
    try {
      if (preference === 'auto') {
        localStorage.removeItem(THEME_STORAGE_KEY);
      } else {
        localStorage.setItem(THEME_STORAGE_KEY, preference);
      }
    } catch {
      // Stockage indisponible : le choix vaut pour la session.
    }
  }

  private read(): ThemePreference {
    try {
      const stored = localStorage.getItem(THEME_STORAGE_KEY);
      return isPreference(stored) ? stored : 'auto';
    } catch {
      return 'auto';
    }
  }

  // Auto : chaque balise garde la couleur de son média (clair/sombre du système).
  // Choix manuel : les balises prennent toutes la couleur du thème choisi, quel que soit le système.
  private updateThemeColor(preference: ThemePreference, effective: 'light' | 'dark'): void {
    this.document.querySelectorAll('meta[name="theme-color"]').forEach((meta) => {
      const forDark = meta.getAttribute('media')?.includes('dark') ?? false;
      const color = preference === 'auto' && meta.hasAttribute('media') ? THEME_COLOR[forDark ? 'dark' : 'light'] : THEME_COLOR[effective];
      meta.setAttribute('content', color);
    });
  }

  private apply(preference: ThemePreference): void {
    const root = this.document.documentElement;
    if (preference === 'auto') {
      root.removeAttribute('data-theme');
    } else {
      root.setAttribute('data-theme', preference);
    }
    const effective = preference === 'auto' ? (this.systemDark?.matches ? 'dark' : 'light') : preference;
    this.updateThemeColor(preference, effective);
  }
}
