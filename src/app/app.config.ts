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
  authInterceptor,
  provideAuth,
  withAppInitializerAuthCheck,
} from 'angular-auth-oidc-client';
import { provideCharts, withDefaultRegisterables } from 'ng2-charts';
import { routes } from './app.routes';
import { authConfig } from './core/auth/auth.config';

export const appConfig: ApplicationConfig = {
  providers: [
    provideBrowserGlobalErrorListeners(),
    // withComponentInputBinding: route parameters such as :id arrive as component inputs
    provideRouter(routes, withComponentInputBinding()),
    // Login: on startup, finish a returning Auth0 sign-in (the ?code= in the URL) or restore the session,
    // before any route guard runs
    provideAuth({ config: authConfig }, withAppInitializerAuthCheck()),
    // HttpClient for calling the API (fetch: the browser's modern request API).
    // authInterceptor adds "Authorization: Bearer <token>" to requests to our API (secureRoutes in authConfig)
    provideHttpClient(withFetch(), withInterceptors([authInterceptor()])),
    // Chart.js (through ng2-charts) for the revenue chart
    provideCharts(withDefaultRegisterables()),
    // <mat-icon> uses the "Material Symbols Outlined" font loaded in index.html
    provideAppInitializer(() => {
      inject(MatIconRegistry).setDefaultFontSetClass('material-symbols-outlined');
    }),
  ],
};
