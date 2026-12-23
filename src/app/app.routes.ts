import { Routes } from '@angular/router';
import { authGuard, guestGuard } from './core/auth/auth.guards';
import { Shell } from './layout/shell/shell';

/**
 * Every page is lazy-loaded (loadComponent): its code is only downloaded when the page is first opened.
 * `title` is shown in the top bar and in the browser tab.
 * /login is the only public page; everything inside the shell needs a signed-in user (authGuard).
 */
export const routes: Routes = [
  {
    path: 'login',
    title: 'Sign in',
    canActivate: [guestGuard],
    loadComponent: () => import('./pages/login/login').then((m) => m.Login),
  },
  {
    // Outside the shell: a clean page for the printer, without the menu and top bar.
    // Must come before '' because the shell's '**' would match it first.
    path: 'orders/:id/print',
    title: 'Order summary',
    canActivate: [authGuard],
    loadComponent: () => import('./pages/order-summary/order-summary').then((m) => m.OrderSummary),
  },
  {
    path: '',
    component: Shell,
    canActivate: [authGuard],
    children: [
      { path: '', pathMatch: 'full', redirectTo: 'dashboard' },
      {
        path: 'dashboard',
        title: 'Dashboard',
        loadComponent: () => import('./pages/dashboard/dashboard').then((m) => m.Dashboard),
      },
      {
        path: 'vehicles',
        title: 'Vehicles',
        loadComponent: () => import('./pages/vehicles/vehicles').then((m) => m.Vehicles),
      },
      {
        // The parameter route: /vehicles/3 shows vehicle 3 (the id arrives as the component's `id` input)
        path: 'vehicles/:id',
        title: 'Vehicle',
        loadComponent: () => import('./pages/vehicle-detail/vehicle-detail').then((m) => m.VehicleDetail),
      },
      {
        path: 'orders/:id',
        title: 'Service order',
        loadComponent: () => import('./pages/order-detail/order-detail').then((m) => m.OrderDetail),
      },
      {
        path: 'board',
        title: 'Workshop board',
        loadComponent: () => import('./pages/board/board').then((m) => m.Board),
      },
      {
        path: 'reports/revenue',
        title: 'Revenue',
        loadComponent: () => import('./pages/revenue/revenue').then((m) => m.Revenue),
      },
      {
        path: '**',
        title: 'Page not found',
        loadComponent: () => import('./pages/not-found/not-found').then((m) => m.NotFound),
      },
    ],
  },
];
