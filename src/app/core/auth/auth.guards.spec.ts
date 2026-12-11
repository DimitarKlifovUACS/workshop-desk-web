import { TestBed } from '@angular/core/testing';
import { Router, UrlTree, provideRouter } from '@angular/router';
import { OidcSecurityService } from 'angular-auth-oidc-client';
import { Observable, firstValueFrom, of } from 'rxjs';
import { authGuard, guestGuard } from './auth.guards';

function setup(isAuthenticated: boolean): void {
  TestBed.configureTestingModule({
    providers: [
      provideRouter([]),
      { provide: OidcSecurityService, useValue: { isAuthenticated$: of({ isAuthenticated }) } },
    ],
  });
}

async function run(guard: typeof authGuard): Promise<boolean | UrlTree> {
  const result = TestBed.runInInjectionContext(() => guard({} as never, {} as never));
  return firstValueFrom(result as Observable<boolean | UrlTree>);
}

describe('authGuard', () => {
  it('lets a signed-in user in', async () => {
    setup(true);
    expect(await run(authGuard)).toBe(true);
  });

  it('sends a signed-out user to /login', async () => {
    setup(false);
    const result = await run(authGuard);
    expect(TestBed.inject(Router).serializeUrl(result as UrlTree)).toBe('/login');
  });
});

describe('guestGuard', () => {
  it('shows /login to a signed-out user', async () => {
    setup(false);
    expect(await run(guestGuard)).toBe(true);
  });

  it('sends a signed-in user to the dashboard', async () => {
    setup(true);
    const result = await run(guestGuard);
    expect(TestBed.inject(Router).serializeUrl(result as UrlTree)).toBe('/dashboard');
  });
});
