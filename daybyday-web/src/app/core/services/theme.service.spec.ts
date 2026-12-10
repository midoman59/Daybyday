import { TestBed } from '@angular/core/testing';
import { THEME_STORAGE_KEY, ThemeService } from './theme.service';

describe('ThemeService', () => {
  const root = document.documentElement;

  function create(): ThemeService {
    TestBed.resetTestingModule();
    return TestBed.inject(ThemeService);
  }

  beforeEach(() => {
    localStorage.removeItem(THEME_STORAGE_KEY);
    root.removeAttribute('data-theme');
  });

  afterEach(() => {
    localStorage.removeItem(THEME_STORAGE_KEY);
    root.removeAttribute('data-theme');
  });

  it('starts in auto without attribute when nothing is stored', () => {
    const service = create();
    TestBed.flushEffects();
    expect(service.preference()).toBe('auto');
    expect(root.hasAttribute('data-theme')).toBeFalse();
  });

  it('applies and stores a manual choice without reloading', () => {
    const service = create();
    service.set('dark');
    TestBed.flushEffects();
    expect(root.getAttribute('data-theme')).toBe('dark');
    expect(localStorage.getItem(THEME_STORAGE_KEY)).toBe('dark');

    service.set('light');
    TestBed.flushEffects();
    expect(root.getAttribute('data-theme')).toBe('light');
  });

  it('restores the stored choice on startup', () => {
    localStorage.setItem(THEME_STORAGE_KEY, 'light');
    const service = create();
    TestBed.flushEffects();
    expect(service.preference()).toBe('light');
    expect(root.getAttribute('data-theme')).toBe('light');
  });

  it('removes the key and the attribute when going back to auto', () => {
    const service = create();
    service.set('dark');
    service.set('auto');
    TestBed.flushEffects();
    expect(localStorage.getItem(THEME_STORAGE_KEY)).toBeNull();
    expect(root.hasAttribute('data-theme')).toBeFalse();
  });

  it('treats an unknown stored value as auto', () => {
    localStorage.setItem(THEME_STORAGE_KEY, 'sepia');
    const service = create();
    expect(service.preference()).toBe('auto');
  });

  it('never touches the item state key', () => {
    localStorage.setItem('daybyday.state', '{"backlog":[],"today":[],"currentDayKey":""}');
    const service = create();
    service.set('dark');
    expect(localStorage.getItem('daybyday.state')).toBe('{"backlog":[],"today":[],"currentDayKey":""}');
    localStorage.removeItem('daybyday.state');
  });

  it('keeps the choice for the session when storage throws', () => {
    const service = create();
    spyOn(Storage.prototype, 'setItem').and.throwError('denied');
    service.set('dark');
    expect(service.preference()).toBe('dark');
  });
  describe('couleur système et meta theme-color', () => {
    let metas: HTMLMetaElement[];
    let listener: (() => void) | null;
    let systemDark: boolean;

    beforeEach(() => {
      listener = null;
      systemDark = false;
      metas = [
        ['#f5f6fc', '(prefers-color-scheme: light)'],
        ['#0a0c16', '(prefers-color-scheme: dark)'],
      ].map(([content, media]) => {
        const meta = document.createElement('meta');
        meta.name = 'theme-color';
        meta.content = content;
        meta.media = media;
        document.head.appendChild(meta);
        return meta;
      });
      spyOn(window, 'matchMedia').and.callFake(
        () =>
          ({
            get matches() {
              return systemDark;
            },
            addEventListener: (_: string, cb: () => void) => (listener = cb),
            removeEventListener: () => undefined,
          }) as unknown as MediaQueryList,
      );
    });

    afterEach(() => metas.forEach((m) => m.remove()));

    const colors = () => metas.map((m) => m.getAttribute('content'));

    it('en Auto, suit le changement du système en direct et met à jour la couleur de la barre', () => {
      const service = create();
      TestBed.flushEffects();
      expect(service.preference()).toBe('auto');
      expect(colors()).toEqual(['#f5f6fc', '#0a0c16']);
      expect(root.hasAttribute('data-theme')).toBeFalse();

      systemDark = true;
      listener?.();
      expect(root.hasAttribute('data-theme')).toBeFalse();
      expect(colors()).toEqual(['#f5f6fc', '#0a0c16']);
      expect(listener).not.toBeNull();
    });

    it('en Auto avec système sombre sans média, la balise unique prend la couleur sombre', () => {
      metas.forEach((m) => m.removeAttribute('media'));
      systemDark = true;
      const service = create();
      TestBed.flushEffects();
      expect(service.preference()).toBe('auto');
      expect(colors()).toEqual(['#0a0c16', '#0a0c16']);

      systemDark = false;
      listener?.();
      expect(colors()).toEqual(['#f5f6fc', '#f5f6fc']);
    });

    it('un choix manuel impose sa couleur à toutes les balises, malgré le système', () => {
      const service = create();
      service.set('dark');
      TestBed.flushEffects();
      expect(colors()).toEqual(['#0a0c16', '#0a0c16']);

      service.set('light');
      TestBed.flushEffects();
      expect(colors()).toEqual(['#f5f6fc', '#f5f6fc']);

      service.set('auto');
      TestBed.flushEffects();
      expect(colors()).toEqual(['#f5f6fc', '#0a0c16']);
    });

    it('un choix manuel ignore les changements du système', () => {
      const service = create();
      service.set('light');
      TestBed.flushEffects();
      systemDark = true;
      listener?.();
      expect(colors()).toEqual(['#f5f6fc', '#f5f6fc']);
    });
  });
});
