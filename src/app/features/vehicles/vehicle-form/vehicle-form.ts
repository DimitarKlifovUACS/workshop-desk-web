import { Component, effect, inject, input, output } from '@angular/core';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { NewVehicle } from '../../../core/models';

const NEXT_YEAR = new Date().getFullYear() + 1;

/**
 * Reusable vehicle form. It only collects and checks the input; whoever uses it decides what "save" does.
 * The rules match the API's (all fields required, year >= 1886), so most mistakes are caught before sending.
 * Errors the API still returns (e.g. a duplicate plate) come back in through `fieldErrors` / `formError`.
 */
@Component({
  selector: 'app-vehicle-form',
  imports: [ReactiveFormsModule, MatFormFieldModule, MatInputModule, MatButtonModule, MatProgressSpinnerModule],
  templateUrl: './vehicle-form.html',
  styleUrl: './vehicle-form.scss',
})
export class VehicleForm {
  readonly saving = input(false);
  readonly fieldErrors = input<Record<string, string>>({});
  readonly formError = input<string | null>(null);
  readonly submitLabel = input('Save');

  readonly submitted = output<NewVehicle>();
  readonly cancelled = output<void>();

  protected readonly minYear = 1886;
  protected readonly maxYear = NEXT_YEAR;

  protected readonly form = inject(NonNullableFormBuilder).group({
    licensePlate: ['', [Validators.required, Validators.maxLength(20)]],
    ownerName: ['', [Validators.required, Validators.maxLength(100)]],
    make: ['', [Validators.required, Validators.maxLength(50)]],
    model: ['', [Validators.required, Validators.maxLength(50)]],
    year: [new Date().getFullYear(), [Validators.required, Validators.min(1886), Validators.max(NEXT_YEAR)]],
  });

  constructor() {
    // Show the API's validation messages on the matching fields
    effect(() => {
      for (const [field, message] of Object.entries(this.fieldErrors())) {
        const control = this.form.get(field);
        control?.setErrors({ ...control.errors, server: message });
        control?.markAsTouched();
      }
    });
  }

  protected submit(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched(); // reveal every message at once
      return;
    }
    const value = this.form.getRawValue();
    this.submitted.emit({
      licensePlate: value.licensePlate.trim().toUpperCase(),
      ownerName: value.ownerName.trim(),
      make: value.make.trim(),
      model: value.model.trim(),
      year: Number(value.year),
    });
  }
}
