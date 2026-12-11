import { DestroyRef, Injectable, inject, signal } from '@angular/core';
import { Observable, Subscription, finalize, forkJoin, tap } from 'rxjs';
import { toApiError } from '../../core/api/api-error';
import { WorkshopApi } from '../../core/api/workshop-api';
import { ServiceOrder, Vehicle } from '../../core/models';

/**
 * State of one vehicle's detail page: the vehicle and its order history.
 *
 * Unlike VehiclesStore this is NOT a root service: the page provides it (providers: [VehicleDetailStore]),
 * so every visit gets a fresh store and an old vehicle is never shown while the next one loads.
 */
@Injectable()
export class VehicleDetailStore {
  private readonly api = inject(WorkshopApi);

  readonly vehicle = signal<Vehicle | null>(null);
  readonly orders = signal<ServiceOrder[]>([]);
  readonly loading = signal(true);
  readonly error = signal<string | null>(null);
  readonly opening = signal(false); // while a new order is being created

  private vehicleId = 0;
  private request?: Subscription;

  constructor() {
    inject(DestroyRef).onDestroy(() => this.request?.unsubscribe());
  }

  load(id: number): void {
    this.vehicleId = id;
    this.request?.unsubscribe(); // forget an older request (e.g. when switching vehicles quickly)

    if (!Number.isInteger(id) || id <= 0) {
      this.loading.set(false);
      this.error.set('This vehicle was not found.');
      return;
    }

    this.loading.set(true);
    this.error.set(null);
    // forkJoin: send both requests at the same time and continue when both have answered
    this.request = forkJoin({
      vehicle: this.api.getVehicle(id),
      orders: this.api.getVehicleOrders(id),
    }).subscribe({
      next: ({ vehicle, orders }) => {
        this.vehicle.set(vehicle);
        this.orders.set(orders);
        this.loading.set(false);
      },
      error: (error: unknown) => {
        const apiError = toApiError(error);
        this.error.set(
          apiError.status === 404
            ? 'This vehicle was not found. It may have been deleted.'
            : apiError.message,
        );
        this.loading.set(false);
      },
    });
  }

  reload(): void {
    this.load(this.vehicleId);
  }

  /** Opens a new service order for this vehicle; it appears at the top of the history (newest first). */
  openOrder(): Observable<ServiceOrder> {
    this.opening.set(true);
    return this.api.openOrder(this.vehicleId).pipe(
      tap((order) => this.orders.update((orders) => [order, ...orders])),
      finalize(() => this.opening.set(false)),
    );
  }
}
