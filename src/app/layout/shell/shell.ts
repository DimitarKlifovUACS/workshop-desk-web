import { BreakpointObserver } from '@angular/cdk/layout';
import { Component, inject } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatListModule } from '@angular/material/list';
import { MatSidenav, MatSidenavModule } from '@angular/material/sidenav';
import { MatToolbarModule } from '@angular/material/toolbar';
import { NavigationEnd, Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { OidcSecurityService } from 'angular-auth-oidc-client';
import { filter, map } from 'rxjs';
import { ThemeStore } from '../../core/theme/theme.store';

interface NavItem {
  label: string;
  icon: string; // a Material Symbols icon name
  link: string;
}

/**
 * The frame around every signed-in page: sidebar menu, top bar with the page title,
 * and the <router-outlet> where the current page is shown.
 * On screens narrower than 1024px the sidebar becomes a drawer opened with the menu button.
 */
@Component({
  selector: 'app-shell',
  imports: [
    RouterOutlet,
    RouterLink,
    RouterLinkActive,
    MatSidenavModule,
    MatToolbarModule,
    MatListModule,
    MatIconModule,
    MatButtonModule,
  ],
  templateUrl: './shell.html',
  styleUrl: './shell.scss',
})
export class Shell {
  private readonly router = inject(Router);
  private readonly oidc = inject(OidcSecurityService);
  protected readonly themeStore = inject(ThemeStore);

  /** The signed-in user's name and Google picture (from the ID token / user info). */
  protected readonly user = toSignal(
    this.oidc.userData$.pipe(
      map(({ userData }) => ({
        name: (userData?.name as string | undefined) ?? 'Signed in',
        picture: userData?.picture as string | undefined,
      })),
    ),
  );

  protected readonly navItems: NavItem[] = [
    { label: 'Dashboard', icon: 'home', link: '/dashboard' },
    { label: 'Vehicles', icon: 'directions_car', link: '/vehicles' },
    { label: 'Workshop board', icon: 'view_kanban', link: '/board' },
    { label: 'Revenue', icon: 'bar_chart', link: '/reports/revenue' },
  ];

  /** true on screens 1024px and wider: the sidebar is always visible there. */
  protected readonly isDesktop = toSignal(
    inject(BreakpointObserver)
      .observe('(min-width: 1024px)')
      .pipe(map((state) => state.matches)),
    { initialValue: true },
  );

  /** Title of the current page, taken from the `title` of the active route (see app.routes.ts). */
  protected readonly pageTitle = toSignal(
    this.router.events.pipe(
      filter((event) => event instanceof NavigationEnd),
      map(() => this.currentTitle()),
    ),
    { initialValue: this.currentTitle() },
  );

  /** On phones and tablets the drawer closes after choosing a page. */
  protected closeOnMobile(sidenav: MatSidenav): void {
    if (!this.isDesktop()) {
      sidenav.close();
    }
  }

  /** Signs out at the app and at Auth0, then Auth0 sends the user back to the app (and the guard to /login). */
  protected logout(): void {
    this.oidc.logoff().subscribe();
  }

  private currentTitle(): string {
    let route = this.router.routerState.snapshot.root;
    while (route.firstChild) {
      route = route.firstChild;
    }
    return route.title ?? '';
  }
}
