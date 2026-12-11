import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { OidcSecurityService } from 'angular-auth-oidc-client';
import { map, take } from 'rxjs';

/** Protects the signed-in part of the app: without a session the user is sent to /login. */
export const authGuard: CanActivateFn = () => {
  const router = inject(Router);
  return inject(OidcSecurityService).isAuthenticated$.pipe(
    take(1),
    map(({ isAuthenticated }) => (isAuthenticated ? true : router.createUrlTree(['/login']))),
  );
};

/** For /login only: someone who is already signed in goes straight to the dashboard. */
export const guestGuard: CanActivateFn = () => {
  const router = inject(Router);
  return inject(OidcSecurityService).isAuthenticated$.pipe(
    take(1),
    map(({ isAuthenticated }) => (isAuthenticated ? router.createUrlTree(['/dashboard']) : true)),
  );
};
