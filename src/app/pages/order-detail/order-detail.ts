import { DatePipe } from '@angular/common';
import {
  Component,
  computed,
  effect,
  inject,
  input,
  signal,
  untracked,
  viewChild,
} from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatDialog } from '@angular/material/dialog';
import { MatIconModule } from '@angular/material/icon';
import { MatSnackBar } from '@angular/material/snack-bar';
import { MatTooltipModule } from '@angular/material/tooltip';
import { Router, RouterLink } from '@angular/router';
import { filter, switchMap } from 'rxjs';
import { toApiError } from '../../core/api/api-error';
import { NewPart, NewWorkItem, Part, WorkItem, WorkItemStatus } from '../../core/models';
import { OrderDetailStore } from '../../features/orders/order-detail.store';
import { PartForm } from '../../features/orders/part-form/part-form';
import { WorkItemCard } from '../../features/orders/work-item-card/work-item-card';
import { WorkItemForm } from '../../features/orders/work-item-form/work-item-form';
import { confirmAction } from '../../shared/confirm-dialog/confirm-dialog';
import { MoneyTotal } from '../../shared/money-total/money-total';
import { PageState } from '../../shared/page-state/page-state';
import { StatusBadge } from '../../shared/status-badge/status-badge';

/**
 * /orders/:id — one service order: its work items, its parts and totals, and the actions on the order.
 * It explains the completion rule before the user tries (the Complete button says what is still not done),
 * and still handles the API's 409 if the data changed meanwhile (e.g. in another tab).
 */
@Component({
  selector: 'app-order-detail',
  imports: [
    RouterLink,
    DatePipe,
    MatButtonModule,
    MatIconModule,
    MatTooltipModule,
    PageState,
    StatusBadge,
    MoneyTotal,
    WorkItemCard,
    WorkItemForm,
    PartForm,
  ],
  providers: [OrderDetailStore],
  templateUrl: './order-detail.html',
  styleUrl: './order-detail.scss',
})
export class OrderDetail {
  readonly id = input.required<string>();

  protected readonly store = inject(OrderDetailStore);
  private readonly dialog = inject(MatDialog);
  private readonly snackBar = inject(MatSnackBar);
  private readonly router = inject(Router);

  private readonly workItemForm = viewChild(WorkItemForm);
  private readonly partForm = viewChild(PartForm);

  /** "Replace timing belt, Oil change": the work still blocking completion, named in the hint. */
  protected readonly unfinishedNames = computed(() =>
    this.store
      .unfinishedItems()
      .map((item) => item.description)
      .join(', '),
  );

  protected readonly addingWorkItem = signal(false);
  protected readonly addingPart = signal(false);
  protected readonly completing = signal(false);

  constructor() {
    effect(() => {
      const id = Number(this.id());
      untracked(() => this.store.load(id));
    });
  }

  // ---- Work items ----

  protected addWorkItem(workItem: NewWorkItem): void {
    this.addingWorkItem.set(true);
    this.store.addWorkItem(workItem).subscribe({
      next: () => {
        this.addingWorkItem.set(false);
        this.workItemForm()?.reset();
      },
      error: (error: unknown) => {
        this.addingWorkItem.set(false);
        this.showError(error);
      },
    });
  }

  protected moveWorkItem(item: WorkItem, status: WorkItemStatus): void {
    this.store
      .moveWorkItem(item.id, status)
      .subscribe({ error: (error: unknown) => this.showError(error) });
  }

  protected deleteWorkItem(item: WorkItem): void {
    confirmAction(this.dialog, {
      title: 'Delete work item?',
      message: `"${item.description}" will be removed from this order.`,
    })
      .pipe(
        filter((confirmed) => confirmed),
        switchMap(() => this.store.deleteWorkItem(item.id)),
      )
      .subscribe({ error: (error: unknown) => this.showError(error) });
  }

  // ---- Parts ----

  protected addPart(part: NewPart): void {
    this.addingPart.set(true);
    this.store.addPart(part).subscribe({
      next: () => {
        this.addingPart.set(false);
        this.partForm()?.reset();
      },
      error: (error: unknown) => {
        this.addingPart.set(false);
        this.showError(error);
      },
    });
  }

  protected deletePart(part: Part): void {
    confirmAction(this.dialog, {
      title: 'Delete part?',
      message: `${part.quantity} × ${part.name} will be removed from this order.`,
    })
      .pipe(
        filter((confirmed) => confirmed),
        switchMap(() => this.store.deletePart(part.id)),
      )
      .subscribe({ error: (error: unknown) => this.showError(error) });
  }

  // ---- The order ----

  protected completeOrder(): void {
    confirmAction(this.dialog, {
      title: 'Complete this order?',
      message: 'A completed order is locked: its work items and parts can no longer be changed.',
      confirmText: 'Complete order',
    })
      .pipe(
        filter((confirmed) => confirmed),
        switchMap(() => {
          this.completing.set(true);
          return this.store.complete();
        }),
      )
      .subscribe({
        next: () => {
          this.completing.set(false);
          this.snackBar.open('Order completed.', 'OK', { duration: 4000 });
        },
        error: (error: unknown) => {
          this.completing.set(false);
          this.showError(error);
        },
      });
  }

  protected deleteOrder(): void {
    const order = this.store.order();
    if (!order) {
      return;
    }
    confirmAction(this.dialog, {
      title: `Delete order #${order.id}?`,
      message:
        'The order, its work items and parts will no longer be shown, and it will not count in revenue.',
    })
      .pipe(
        filter((confirmed) => confirmed),
        switchMap(() => this.store.deleteOrder()),
      )
      .subscribe({
        next: () => {
          this.snackBar.open(`Order #${order.id} deleted.`, 'OK', { duration: 4000 });
          void this.router.navigate(['/vehicles', order.vehicleId]);
        },
        error: (error: unknown) => this.showError(error),
      });
  }

  /**
   * Shows the error. A 409 (business rule) or 404 means the page is out of date (changed elsewhere),
   * so the order is reloaded to show the real state.
   */
  private showError(error: unknown): void {
    const apiError = toApiError(error);
    this.snackBar.open(apiError.message, 'OK', { duration: 6000 });
    if (apiError.status === 409 || apiError.status === 404) {
      this.store.reload();
    }
  }
}
