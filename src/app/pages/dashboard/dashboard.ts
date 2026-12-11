import { DatePipe } from '@angular/common';
import { Component, inject } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { MatIconModule } from '@angular/material/icon';
import { RouterLink } from '@angular/router';
import { OidcSecurityService } from 'angular-auth-oidc-client';
import { map } from 'rxjs';
import { DashboardStore } from '../../features/dashboard/dashboard.store';
import { MoneyTotal } from '../../shared/money-total/money-total';
import { PageState } from '../../shared/page-state/page-state';
import { RevenueChart } from '../../shared/revenue-chart/revenue-chart';
import { StatusBadge } from '../../shared/status-badge/status-badge';

/** /dashboard — the home page: four key figures, revenue of the last 6 months and the newest open orders. */
@Component({
  selector: 'app-dashboard',
  imports: [RouterLink, DatePipe, MatIconModule, PageState, MoneyTotal, RevenueChart, StatusBadge],
  providers: [DashboardStore],
  templateUrl: './dashboard.html',
  styleUrl: './dashboard.scss',
})
export class Dashboard {
  protected readonly store = inject(DashboardStore);

  /** "Dimitar": the first name from the Google profile, for the greeting. */
  protected readonly firstName = toSignal(
    inject(OidcSecurityService).userData$.pipe(
      map(
        ({ userData }) =>
          (userData?.given_name as string | undefined) ??
          (userData?.name as string | undefined) ??
          '',
      ),
    ),
    { initialValue: '' },
  );

  constructor() {
    this.store.load();
  }
}
