import { DestroyRef, Injectable, computed, inject, signal } from '@angular/core';
import { Subscription, forkJoin } from 'rxjs';
import { toApiError } from '../../core/api/api-error';
import { WorkshopApi } from '../../core/api/workshop-api';
import { RevenueMonth, ServiceOrder, WorkItem } from '../../core/models';
import { lastMonths } from '../revenue/revenue-months';

/** Everything the dashboard shows, loaded together; provided by the page so it is fresh on every visit. */
@Injectable()
export class DashboardStore {
  private readonly api = inject(WorkshopApi);

  readonly vehicleCount = signal(0);
  readonly openOrders = signal<ServiceOrder[]>([]);
  private readonly workItems = signal<WorkItem[]>([]);
  private readonly revenueRows = signal<RevenueMonth[]>([]);
  readonly loading = signal(true);
  readonly error = signal<string | null>(null);

  readonly inProgressCount = computed(
    () => this.workItems().filter((item) => item.status === 'IN_PROGRESS').length,
  );
  readonly waitingCount = computed(
    () => this.workItems().filter((item) => item.status === 'TODO').length,
  );
  readonly months = computed(() => lastMonths(this.revenueRows(), new Date(), 6));
  readonly revenueThisMonth = computed(() => this.months().at(-1)?.revenue ?? 0);
  readonly latestOpenOrders = computed(() => this.openOrders().slice(0, 5)); // already newest first

  private request?: Subscription;

  constructor() {
    inject(DestroyRef).onDestroy(() => this.request?.unsubscribe());
  }

  load(): void {
    this.request?.unsubscribe();
    this.loading.set(true);
    this.error.set(null);
    this.request = forkJoin({
      vehicles: this.api.getVehicles({ size: 1 }), // only the total count is needed
      openOrders: this.api.getOrders('OPEN'),
      workItems: this.api.getBoardWorkItems('OPEN'),
      revenue: this.api.getRevenueByMonth(),
    }).subscribe({
      next: ({ vehicles, openOrders, workItems, revenue }) => {
        this.vehicleCount.set(vehicles.totalElements);
        this.openOrders.set(openOrders);
        this.workItems.set(workItems);
        this.revenueRows.set(revenue);
        this.loading.set(false);
      },
      error: (error: unknown) => {
        this.error.set(toApiError(error).message);
        this.loading.set(false);
      },
    });
  }
}
