import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { OidcSecurityService } from 'angular-auth-oidc-client';
import { of } from 'rxjs';
import { Shell } from './shell';

@Component({ template: '<p>test page</p>' })
class TestPage {}

describe('Shell', () => {
  const logoff = vi.fn(() => of(null));

  beforeEach(async () => {
    logoff.mockClear();
    await TestBed.configureTestingModule({
      imports: [Shell],
      providers: [
        provideRouter([
          {
            path: '',
            component: Shell,
            children: [{ path: 'dashboard', title: 'Dashboard', component: TestPage }],
          },
        ]),
        // A fake login service: a signed-in test user
        {
          provide: OidcSecurityService,
          useValue: {
            userData$: of({ userData: { name: 'Test User', picture: 'https://example.com/me.png' } }),
            logoff,
          },
        },
      ],
    }).compileComponents();
  });

  it('shows a menu link for every main page', async () => {
    const fixture = TestBed.createComponent(Shell);
    await fixture.whenStable();
    const links = Array.from((fixture.nativeElement as HTMLElement).querySelectorAll('mat-nav-list a'));

    expect(links.map((link) => link.getAttribute('href'))).toEqual([
      '/dashboard',
      '/vehicles',
      '/board',
      '/reports/revenue',
    ]);
    expect(links.map((link) => link.textContent?.trim())).toEqual(
      expect.arrayContaining([
        expect.stringContaining('Dashboard'),
        expect.stringContaining('Vehicles'),
        expect.stringContaining('Workshop board'),
        expect.stringContaining('Revenue'),
      ]),
    );
  });

  it('shows the title of the current page in the top bar', async () => {
    const fixture = TestBed.createComponent(Shell);
    await TestBed.inject(Router).navigateByUrl('/dashboard');
    await fixture.whenStable();
    fixture.detectChanges();

    const title = (fixture.nativeElement as HTMLElement).querySelector('.page-title');
    expect(title?.textContent?.trim()).toBe('Dashboard');
  });

  it('shows the signed-in user and signs out with the button', async () => {
    const fixture = TestBed.createComponent(Shell);
    await fixture.whenStable();
    const element = fixture.nativeElement as HTMLElement;

    expect(element.querySelector('.user-name')?.textContent).toContain('Test User');

    (element.querySelector('button[aria-label="Sign out"]') as HTMLButtonElement).click();
    expect(logoff).toHaveBeenCalled();
  });

  it('switches between the dark and light theme with the button', async () => {
    const fixture = TestBed.createComponent(Shell);
    await fixture.whenStable();
    const element = fixture.nativeElement as HTMLElement;
    const button = (label: string) =>
      element.querySelector<HTMLButtonElement>(`button[aria-label="${label}"]`);

    button('Switch to light theme')?.click();
    await fixture.whenStable();
    expect(document.documentElement.dataset['theme']).toBe('light');

    button('Switch to dark theme')?.click(); // the label now offers the way back
    await fixture.whenStable();
    expect(document.documentElement.dataset['theme']).toBeUndefined();
    localStorage.removeItem('wd-theme');
  });
});
