import { Injectable, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed, toObservable } from '@angular/core/rxjs-interop';
import { Observable, catchError, debounceTime, map, of, switchMap, tap } from 'rxjs';
import { toApiError } from '../../core/api/api-error';
import { WorkshopApi } from '../../core/api/workshop-api';
import { NewVehicle, Vehicle } from '../../core/models';

/**
 * State of the vehicle list, kept in signals (the project's state-management choice).
 *
 * Components only read signals (vehicles, total, loading, error) and call methods (setSearch, setPage, reload).
 * Whenever the search text or the page changes, the store loads the matching page from the API.
 * Because the store is a root service, the search and page are kept when you leave the page and come back.
 */
@Injectable({ providedIn: 'root' })
export class VehiclesStore {
  private readonly api = inject(WorkshopApi);

  // ---- What the user asked for ----
  readonly search = signal('');
  readonly pageIndex = signal(0);
  readonly pageSize = signal(10);
  private readonly reloadCount = signal(0); // changing it forces a new request (Retry, after adding/deleting)

  // ---- What the API answered ----
  readonly vehicles = signal<Vehicle[]>([]);
  readonly total = signal(0);
  readonly loading = signal(true);
  readonly error = signal<string | null>(null);

  readonly isEmpty = computed(() => !this.loading() && !this.error() && this.vehicles().length === 0);

  private readonly query = computed(() => ({
    search: this.search().trim(),
    page: this.pageIndex(),
    size: this.pageSize(),
    reload: this.reloadCount(),
  }));

  constructor() {
    toObservable(this.query)
      .pipe(
        // wait until the user stops typing for a moment, instead of one request per key press
        debounceTime(300),
        tap(() => {
          this.loading.set(true);
          this.error.set(null);
        }),
        // switchMap cancels the previous request if a newer one starts, so an old answer can never overwrite a new one
        switchMap(({ search, page, size }) =>
          this.api.getVehicles({ search, page, size, sort: 'licensePlate,asc' }).pipe(
            map((result) => ({ result, failure: null })),
            catchError((error: unknown) => of({ result: null, failure: toApiError(error) })),
          ),
        ),
        takeUntilDestroyed(),
      )
      .subscribe(({ result, failure }) => {
        this.loading.set(false);
        if (failure) {
          this.error.set(failure.message);
          return;
        }
        this.vehicles.set(result?.content ?? []);
        this.total.set(result?.totalElements ?? 0);
      });
  }

  setSearch(text: string): void {
    this.search.set(text);
    this.pageIndex.set(0); // a new search starts at the first page
  }

  setPage(pageIndex: number, pageSize: number): void {
    this.pageIndex.set(pageIndex);
    this.pageSize.set(pageSize);
  }

  reload(): void {
    this.reloadCount.update((count) => count + 1);
  }

  /** Creates a vehicle and refreshes the list. Errors are left to the caller (the form shows them). */
  createVehicle(vehicle: NewVehicle): Observable<Vehicle> {
    return this.api.createVehicle(vehicle).pipe(tap(() => this.reload()));
  }

  /** Deletes a vehicle and refreshes the list. */
  deleteVehicle(id: number): Observable<void> {
    return this.api.deleteVehicle(id).pipe(tap(() => this.reload()));
  }
}
