import { DestroyRef, Injectable, computed, inject, signal } from '@angular/core';
import { Observable, Subscription, forkJoin, tap } from 'rxjs';
import { toApiError } from '../../core/api/api-error';
import { WorkshopApi } from '../../core/api/workshop-api';
import {
  NewPart,
  NewWorkItem,
  Part,
  ServiceOrder,
  WorkItem,
  WorkItemStatus,
} from '../../core/models';

/**
 * State of one order's page: the order, its work items and its parts, plus the business rules the UI needs:
 * - the completion rule: an order can only be completed when every work item is DONE;
 * - a completed order is locked (nothing can be added, changed or deleted).
 * The API enforces both too (409); the store lets the page explain them before the user even tries.
 *
 * Provided by the page (not root), so each visit starts fresh.
 */
@Injectable()
export class OrderDetailStore {
  private readonly api = inject(WorkshopApi);

  readonly order = signal<ServiceOrder | null>(null);
  readonly workItems = signal<WorkItem[]>([]);
  readonly parts = signal<Part[]>([]);
  readonly loading = signal(true);
  readonly error = signal<string | null>(null);

  readonly isLocked = computed(() => this.order()?.status === 'COMPLETED');
  readonly unfinishedItems = computed(() =>
    this.workItems().filter((item) => item.status !== 'DONE'),
  );
  readonly canComplete = computed(
    () => !!this.order() && !this.isLocked() && this.unfinishedItems().length === 0,
  );
  readonly partsTotal = computed(() =>
    this.parts().reduce((sum, part) => sum + part.quantity * part.unitPrice, 0),
  );
  readonly totalHours = computed(() =>
    this.workItems().reduce((sum, item) => sum + item.estimatedHours, 0),
  );

  private orderId = 0;
  private request?: Subscription;

  constructor() {
    inject(DestroyRef).onDestroy(() => this.request?.unsubscribe());
  }

  load(id: number): void {
    this.orderId = id;
    this.request?.unsubscribe();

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
    }).subscribe({
      next: ({ order, workItems, parts }) => {
        this.order.set(order);
        this.workItems.set(workItems);
        this.parts.set(parts);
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

  // ---- Work items ----

  addWorkItem(workItem: NewWorkItem): Observable<WorkItem> {
    return this.api
      .addWorkItem(this.orderId, workItem)
      .pipe(tap((created) => this.workItems.update((items) => [...items, created])));
  }

  moveWorkItem(id: number, status: WorkItemStatus): Observable<WorkItem> {
    return this.api
      .changeWorkItemStatus(id, status)
      .pipe(
        tap((updated) =>
          this.workItems.update((items) => items.map((item) => (item.id === id ? updated : item))),
        ),
      );
  }

  deleteWorkItem(id: number): Observable<void> {
    return this.api
      .deleteWorkItem(id)
      .pipe(tap(() => this.workItems.update((items) => items.filter((item) => item.id !== id))));
  }

  // ---- Parts ----

  addPart(part: NewPart): Observable<Part> {
    return this.api
      .addPart(this.orderId, part)
      .pipe(tap((created) => this.parts.update((parts) => [...parts, created])));
  }

  deletePart(id: number): Observable<void> {
    return this.api
      .deletePart(id)
      .pipe(tap(() => this.parts.update((parts) => parts.filter((part) => part.id !== id))));
  }

  // ---- The order itself ----

  /** Fails with 409 if a work item is not DONE (e.g. changed in another tab); the page then reloads. */
  complete(): Observable<ServiceOrder> {
    return this.api.completeOrder(this.orderId).pipe(tap((order) => this.order.set(order)));
  }

  deleteOrder(): Observable<void> {
    return this.api.deleteOrder(this.orderId);
  }
}
