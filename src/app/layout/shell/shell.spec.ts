import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { Shell } from './shell';

@Component({ template: '<p>test page</p>' })
class TestPage {}

describe('Shell', () => {
  beforeEach(async () => {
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
      ],
    }).compileComponents();
  });

  it('shows a menu link for every main page', async () => {
    const fixture = TestBed.createComponent(Shell);
    await fixture.whenStable();
    const links = Array.from((fixture.nativeElement as HTMLElement).querySelectorAll('mat-nav-list a'));

    expect(links.map((link) => link.textContent?.trim())).toEqual(
      expect.arrayContaining([
        expect.stringContaining('Dashboard'),
        expect.stringContaining('Vehicles'),
        expect.stringContaining('Workshop board'),
        expect.stringContaining('Revenue'),
      ]),
    );
    expect(links.map((link) => link.getAttribute('href'))).toEqual([
      '/dashboard',
      '/vehicles',
      '/board',
      '/reports/revenue',
    ]);
  });

  it('shows the title of the current page in the top bar', async () => {
    const fixture = TestBed.createComponent(Shell);
    await TestBed.inject(Router).navigateByUrl('/dashboard');
    await fixture.whenStable();
    fixture.detectChanges();

    const title = (fixture.nativeElement as HTMLElement).querySelector('.page-title');
    expect(title?.textContent?.trim()).toBe('Dashboard');
  });
});
