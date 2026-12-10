import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { Component } from '@angular/core';
import { FloatingNavComponent, NAV_DESTINATIONS } from './floating-nav.component';

@Component({ template: '' })
class BlankComponent {}

describe('FloatingNavComponent', () => {
  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [FloatingNavComponent],
      providers: [provideRouter([{ path: 'today', component: BlankComponent }, { path: 'backlog/new', component: BlankComponent }])],
    });
  });

  it('propose Today et Backlog, chacun avec un nom accessible', () => {
    const fixture = TestBed.createComponent(FloatingNavComponent);
    fixture.detectChanges();
    const links = Array.from<HTMLAnchorElement>(fixture.nativeElement.querySelectorAll('a'));
    expect(links.map((a) => a.getAttribute('aria-label'))).toEqual(['Today', 'Backlog']);
    expect(NAV_DESTINATIONS.length).toBe(2);
  });

  it('marque la destination courante, y compris pour un écran enfant', async () => {
    const harness = await RouterTestingHarness.create();
    const fixture = TestBed.createComponent(FloatingNavComponent);
    await harness.navigateByUrl('/backlog/new');
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();
    const current = fixture.nativeElement.querySelector('[aria-current="page"]') as HTMLElement;
    expect(current.getAttribute('aria-label')).toBe('Backlog');
  });
});
