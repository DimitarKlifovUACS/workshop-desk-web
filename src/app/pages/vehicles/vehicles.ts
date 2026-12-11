import { Component, inject } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatDialog } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatPaginatorModule, PageEvent } from '@angular/material/paginator';
import { MatSnackBar } from '@angular/material/snack-bar';
import { MatTableModule } from '@angular/material/table';
import { MatTooltipModule } from '@angular/material/tooltip';
import { RouterLink } from '@angular/router';
import { filter, switchMap } from 'rxjs';
import { toApiError } from '../../core/api/api-error';
import { Vehicle } from '../../core/models';
import { AddVehicleDialog } from '../../features/vehicles/add-vehicle-dialog/add-vehicle-dialog';
import { VehiclesStore } from '../../features/vehicles/vehicles.store';
import { confirmAction } from '../../shared/confirm-dialog/confirm-dialog';
import { PageState } from '../../shared/page-state/page-state';

/** /vehicles — searchable, paged list of all vehicles, with add and delete. Each plate links to the detail page. */
@Component({
  selector: 'app-vehicles',
  imports: [
    RouterLink,
    MatTableModule,
    MatPaginatorModule,
    MatFormFieldModule,
    MatInputModule,
    MatIconModule,
    MatButtonModule,
    MatTooltipModule,
    PageState,
  ],
  templateUrl: './vehicles.html',
  styleUrl: './vehicles.scss',
})
export class Vehicles {
  protected readonly store = inject(VehiclesStore);
  private readonly dialog = inject(MatDialog);
  private readonly snackBar = inject(MatSnackBar);

  protected readonly columns = ['licensePlate', 'owner', 'vehicle', 'year', 'actions'];

  protected onSearch(event: Event): void {
    this.store.setSearch((event.target as HTMLInputElement).value);
  }

  protected onPage(event: PageEvent): void {
    this.store.setPage(event.pageIndex, event.pageSize);
  }

  protected addVehicle(): void {
    this.dialog
      .open<AddVehicleDialog, void, Vehicle>(AddVehicleDialog, { width: '560px', maxWidth: '95vw' })
      .afterClosed()
      .subscribe((created) => {
        if (created) {
          this.snackBar.open(`${created.licensePlate} added.`, 'OK', { duration: 4000 });
        }
      });
  }

  protected deleteVehicle(vehicle: Vehicle): void {
    confirmAction(this.dialog, {
      title: `Delete ${vehicle.licensePlate}?`,
      message: `${vehicle.make} ${vehicle.model} of ${vehicle.ownerName} and its order history will no longer be shown.`,
    })
      .pipe(
        filter((confirmed) => confirmed),
        switchMap(() => this.store.deleteVehicle(vehicle.id)),
      )
      .subscribe({
        next: () => this.snackBar.open(`${vehicle.licensePlate} deleted.`, 'OK', { duration: 4000 }),
        error: (error: unknown) => this.snackBar.open(toApiError(error).message, 'OK', { duration: 6000 }),
      });
  }
}
