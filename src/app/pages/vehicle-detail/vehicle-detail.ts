import { DatePipe } from '@angular/common';
import { Component, effect, inject, input, untracked } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatSnackBar } from '@angular/material/snack-bar';
import { Router, RouterLink } from '@angular/router';
import { toApiError } from '../../core/api/api-error';
import { VehicleDetailStore } from '../../features/vehicles/vehicle-detail.store';
import { PageState } from '../../shared/page-state/page-state';
import { StatusBadge } from '../../shared/status-badge/status-badge';

/**
 * /vehicles/:id — one vehicle, its service order history, and a button to open a new order.
 * The :id route parameter arrives as the `id` input (withComponentInputBinding in app.config.ts).
 */
@Component({
  selector: 'app-vehicle-detail',
  imports: [RouterLink, DatePipe, MatButtonModule, MatIconModule, PageState, StatusBadge],
  providers: [VehicleDetailStore], // one fresh store per visit of this page
  templateUrl: './vehicle-detail.html',
  styleUrl: './vehicle-detail.scss',
})
export class VehicleDetail {
  readonly id = input.required<string>();

  protected readonly store = inject(VehicleDetailStore);
  private readonly snackBar = inject(MatSnackBar);
  private readonly router = inject(Router);

  constructor() {
    // Load whenever the :id changes (e.g. navigating from one vehicle straight to another)
    effect(() => {
      const id = Number(this.id());
      untracked(() => this.store.load(id));
    });
  }

  protected openOrder(): void {
    this.store.openOrder().subscribe({
      next: (order) => {
        this.snackBar.open(`Order #${order.id} opened.`, 'OK', { duration: 4000 });
        void this.router.navigate(['/orders', order.id]); // straight to the new order to add its work
      },
      error: (error: unknown) =>
        this.snackBar.open(toApiError(error).message, 'OK', { duration: 6000 }),
    });
  }
}
