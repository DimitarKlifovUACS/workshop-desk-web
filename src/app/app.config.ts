import { provideHttpClient, withFetch, withInterceptors } from '@angular/common/http';
import {
  ApplicationConfig,
  inject,
  provideAppInitializer,
  provideBrowserGlobalErrorListeners,
} from '@angular/core';
import { MatIconRegistry } from '@angular/material/icon';
import { provideRouter, withComponentInputBinding } from '@angular/router';
import {
  AbstractSecurityStorage,
  authInterceptor,
  DefaultLocalStorageService,
  provideAuth,
  PublicEventsService,
  withAppInitializerAuthCheck,
} from 'angular-auth-oidc-client';
import { routes } from './app.routes';
import { authConfig } from './core/auth/auth.config';
import { SignInResult } from './core/auth/sign-in-result';

export const appConfig: ApplicationConfig = {
  providers: [
    provideBrowserGlobalErrorListeners(),
    // withComponentInputBinding: route parameters such as :id arrive as component inputs
    provideRouter(routes, withComponentInputBinding()),
    // Login: on startup, finish a returning Auth0 sign-in (the ?code= in the URL) or restore the session,
    // before any route guard runs
    // Must come before provideAuth: listens for the result of a returning sign-in (shown on /login if it failed)
    provideAppInitializer(() => inject(SignInResult).start(inject(PublicEventsService))),
    provideAuth({ config: authConfig }, withAppInitializerAuthCheck()),
    // Keep the login state in localStorage instead of the default sessionStorage. Safari on iPhone/iPad
    // can come back from the Google sign-in in a different tab, where sessionStorage is empty: the
    // returning ?code= could not be checked and the user landed on /login again.
    { provide: AbstractSecurityStorage, useClass: DefaultLocalStorageService },
    // HttpClient for calling the API (fetch: the browser's modern request API).
    // authInterceptor adds "Authorization: Bearer <token>" to requests to our API (secureRoutes in authConfig)
    provideHttpClient(withFetch(), withInterceptors([authInterceptor()])),
    // <mat-icon> uses the "Material Symbols Outlined" font loaded in index.html
    provideAppInitializer(() => {
      inject(MatIconRegistry).setDefaultFontSetClass('material-symbols-outlined');
    }),
  ],
};
