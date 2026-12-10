import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { THEME_STORAGE_KEY, ThemeService } from '../../core/services/theme.service';
import { SettingsComponent } from './settings.component';

describe('SettingsComponent', () => {
  beforeEach(() => {
    localStorage.removeItem(THEME_STORAGE_KEY);
    TestBed.configureTestingModule({ providers: [provideRouter([])] });
  });

  afterEach(() => {
    localStorage.removeItem(THEME_STORAGE_KEY);
    document.documentElement.removeAttribute('data-theme');
  });

  function create() {
    const fixture = TestBed.createComponent(SettingsComponent);
    fixture.detectChanges();
    const el: HTMLElement = fixture.nativeElement;
    const radios = Array.from(el.querySelectorAll<HTMLInputElement>('input[type="radio"]'));
    return { fixture, el, radios };
  }

  it('affiche Apparence avec trois boutons radio Auto, Clair, Sombre dans un <main>', () => {
    const { el, radios } = create();
    expect(el.querySelector('main.screen')).not.toBeNull();
    expect(el.querySelector('h1')?.textContent).toContain('Réglages');
    expect(el.querySelector('[role="radiogroup"]')?.getAttribute('aria-labelledby')).toBe('appearance-title');
    expect(radios.map((r) => r.closest('label')?.textContent?.trim())).toEqual(['Auto', 'Clair', 'Sombre']);
    expect(new Set(radios.map((r) => r.name)).size).toBe(1);
  });

  it('coche l\'option du thème courant, sans reposer sur la couleur seule', () => {
    const { radios, el } = create();
    expect(radios.map((r) => r.checked)).toEqual([true, false, false]);
    expect(el.querySelectorAll('.theme-choice__option--selected').length).toBe(1);
  });

  it('applique et mémorise le choix, et déplace la sélection', () => {
    const { fixture, radios, el } = create();
    const theme = TestBed.inject(ThemeService);

    radios[2].click();
    fixture.detectChanges();
    expect(theme.preference()).toBe('dark');
    expect(localStorage.getItem(THEME_STORAGE_KEY)).toBe('dark');
    expect(radios.map((r) => r.checked)).toEqual([false, false, true]);
    expect(el.querySelector('.theme-choice__option--selected')?.textContent).toContain('Sombre');

    radios[0].click();
    fixture.detectChanges();
    expect(theme.preference()).toBe('auto');
    expect(localStorage.getItem(THEME_STORAGE_KEY)).toBeNull();
  });

  it('offre un lien de retour nommé vers Today', () => {
    const { el } = create();
    const back = el.querySelector('a.icon-btn') as HTMLAnchorElement;
    expect(back.getAttribute('aria-label')).toBe('Retour à Today');
  });
});
