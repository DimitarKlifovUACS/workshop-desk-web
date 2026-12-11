import { Injectable, computed, inject, signal } from '@angular/core';
import { toApiError } from '../../core/api/api-error';
import { WorkshopApi } from '../../core/api/workshop-api';
import { RevenueMonth } from '../../core/models';
import { lastMonths } from './revenue-months';

/** Revenue per month (parts of completed orders) for the last 12 months, plus the figures the page shows. */
@Injectable({ providedIn: 'root' })
export class RevenueStore {
  private readonly api = inject(WorkshopApi);

  private readonly rows = signal<RevenueMonth[]>([]);
  readonly loading = signal(true);
  readonly error = signal<string | null>(null);

  readonly months = computed(() => lastMonths(this.rows(), new Date(), 12));
  readonly total = computed(() => this.months().reduce((sum, month) => sum + month.revenue, 0));
  readonly thisMonth = computed(() => this.months().at(-1)?.revenue ?? 0);
  readonly bestMonth = computed(() =>
    this.months().reduce(
      (best, month) => (month.revenue > best.revenue ? month : best),
      this.months()[0],
    ),
  );
  readonly isEmpty = computed(() => !this.loading() && !this.error() && this.total() === 0);

  load(): void {
    this.loading.set(true);
    this.error.set(null);
    this.api.getRevenueByMonth().subscribe({
      next: (rows) => {
        this.rows.set(rows);
        this.loading.set(false);
      },
      error: (error: unknown) => {
        this.error.set(toApiError(error).message);
        this.loading.set(false);
      },
    });
  }
}
