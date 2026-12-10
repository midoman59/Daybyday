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
});
