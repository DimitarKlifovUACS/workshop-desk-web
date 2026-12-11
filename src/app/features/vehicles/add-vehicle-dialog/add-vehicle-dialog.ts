import { Component, inject, signal } from '@angular/core';
import { MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { toApiError } from '../../../core/api/api-error';
import { NewVehicle, Vehicle } from '../../../core/models';
import { VehicleForm } from '../vehicle-form/vehicle-form';
import { VehiclesStore } from '../vehicles.store';

/** Dialog around VehicleForm that creates the vehicle and closes with it, or shows what went wrong. */
@Component({
  selector: 'app-add-vehicle-dialog',
  imports: [MatDialogModule, VehicleForm],
  template: `
    <h2 mat-dialog-title>Add vehicle</h2>
    <mat-dialog-content>
      <app-vehicle-form
        submitLabel="Add vehicle"
        [saving]="saving()"
        [fieldErrors]="fieldErrors()"
        [formError]="formError()"
        (submitted)="save($event)"
        (cancelled)="dialogRef.close()"
      />
    </mat-dialog-content>
  `,
})
export class AddVehicleDialog {
  protected readonly dialogRef = inject<MatDialogRef<AddVehicleDialog, Vehicle>>(MatDialogRef);
  private readonly store = inject(VehiclesStore);

  protected readonly saving = signal(false);
  protected readonly fieldErrors = signal<Record<string, string>>({});
  protected readonly formError = signal<string | null>(null);

  protected save(vehicle: NewVehicle): void {
    this.saving.set(true);
    this.formError.set(null);
    this.store.createVehicle(vehicle).subscribe({
      next: (created) => this.dialogRef.close(created),
      error: (error: unknown) => {
        const apiError = toApiError(error);
        this.saving.set(false);
        this.fieldErrors.set(apiError.fieldErrors);
        // A duplicate plate (409) belongs to the plate field; other problems are shown above the form
        if (apiError.status === 409) {
          this.fieldErrors.set({ licensePlate: apiError.message });
        } else if (Object.keys(apiError.fieldErrors).length === 0) {
          this.formError.set(apiError.message);
        }
      },
    });
  }
}
