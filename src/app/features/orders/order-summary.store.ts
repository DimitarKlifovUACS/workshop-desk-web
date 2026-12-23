import { HttpErrorResponse } from '@angular/common/http';
import { DestroyRef, Injectable, computed, inject, signal } from '@angular/core';
import { Observable, Subscription, catchError, forkJoin, map, of, switchMap, throwError } from 'rxjs';
import { toApiError } from '../../core/api/api-error';
import { WorkshopApi } from '../../core/api/workshop-api';
import { Part, ServiceOrder, Vehicle, WorkItem } from '../../core/models';

/** Everything printed on the order summary. */
export interface OrderSummaryData {
  order: ServiceOrder;
  workItems: WorkItem[];
  parts: Part[];
  /** null when the vehicle was deleted: the order still has the license plate. */
  vehicle: Vehicle | null;
}

/** State of the printable order summary: read-only, loaded once per visit (provided by the page). */
@Injectable()
export class OrderSummaryStore {
  private readonly api = inject(WorkshopApi);

  readonly summary = signal<OrderSummaryData | null>(null);
  readonly loading = signal(true);
  readonly error = signal<string | null>(null);

  readonly partsTotal = computed(() =>
    (this.summary()?.parts ?? []).reduce((sum, part) => sum + part.quantity * part.unitPrice, 0),
  );

  private orderId = 0;
  private request?: Subscription;

  constructor() {
    inject(DestroyRef).onDestroy(() => this.request?.unsubscribe());
  }

  load(id: number): void {
    this.orderId = id;
    this.request?.unsubscribe();
    this.summary.set(null);

    if (!Number.isInteger(id) || id <= 0) {
      this.loading.set(false);
      this.error.set('This order was not found.');
      return;
    }

    this.loading.set(true);
    this.error.set(null);
    this.request = forkJoin({
      order: this.api.getOrder(id),
      workItems: this.api.getOrderWorkItems(id),
      parts: this.api.getOrderParts(id),
    })
      // The owner and car are not part of the order, and the vehicle's id is only known once the order is loaded
      .pipe(
        switchMap((data) =>
          this.getVehicle(data.order.vehicleId).pipe(map((vehicle) => ({ ...data, vehicle }))),
        ),
      )
      .subscribe({
        next: (summary) => {
          this.summary.set(summary);
          this.loading.set(false);
        },
        error: (error: unknown) => {
          const apiError = toApiError(error);
          this.error.set(
            apiError.status === 404
              ? 'This order was not found. It may have been deleted.'
              : apiError.message,
          );
          this.loading.set(false);
        },
      });
  }

  reload(): void {
    this.load(this.orderId);
  }

  /** A deleted vehicle (404) must not stop the summary from printing; any other error still does. */
  private getVehicle(id: number): Observable<Vehicle | null> {
    return this.api
      .getVehicle(id)
      .pipe(
        catchError((error: unknown) =>
          error instanceof HttpErrorResponse && error.status === 404
            ? of(null)
            : throwError(() => error),
        ),
      );
  }
}
