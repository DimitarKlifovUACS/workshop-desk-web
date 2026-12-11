import { Component, inject } from '@angular/core';
import { RevenueStore } from '../../features/revenue/revenue.store';
import { MoneyTotal } from '../../shared/money-total/money-total';
import { PageState } from '../../shared/page-state/page-state';
import { RevenueChart } from '../../shared/revenue-chart/revenue-chart';

/** /reports/revenue — revenue of the last 12 months: three key figures and the chart (with its table). */
@Component({
  selector: 'app-revenue',
  imports: [PageState, MoneyTotal, RevenueChart],
  templateUrl: './revenue.html',
  styleUrl: './revenue.scss',
})
export class Revenue {
  protected readonly store = inject(RevenueStore);

  constructor() {
    this.store.load(); // always fresh: completing an order elsewhere changes the numbers
  }
}
