import { Component, inject, input, output, viewChild } from '@angular/core';
import {
  FormGroupDirective,
  NonNullableFormBuilder,
  ReactiveFormsModule,
  Validators,
} from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { NewPart } from '../../../core/models';

/** Small inline form to add a part to an order. Rules match the API (quantity >= 1, price >= 0.01). */
@Component({
  selector: 'app-part-form',
  imports: [
    ReactiveFormsModule,
    MatFormFieldModule,
    MatInputModule,
    MatButtonModule,
    MatIconModule,
  ],
  templateUrl: './part-form.html',
  styleUrl: '../work-item-form/work-item-form.scss', // same inline layout as the work item form
})
export class PartForm {
  readonly saving = input(false);
  /** The <form [formGroup]> directive: it remembers whether the form was submitted. */
  private readonly formDirective = viewChild.required(FormGroupDirective);

  readonly submitted = output<NewPart>();

  protected readonly form = inject(NonNullableFormBuilder).group({
    name: ['', [Validators.required, Validators.maxLength(100)]],
    quantity: [1, [Validators.required, Validators.min(1), Validators.pattern(/^\d+$/)]],
    unitPrice: [0, [Validators.required, Validators.min(0.01)]],
  });

  protected submit(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    const value = this.form.getRawValue();
    this.submitted.emit({
      name: value.name.trim(),
      quantity: Number(value.quantity),
      unitPrice: Number(value.unitPrice),
    });
  }

  /** Called by the page after the part was saved. */
  reset(): void {
    // resetForm() also clears the "submitted" flag; form.reset() alone would leave it set,
    // and Material would then show "required" errors on the empty fields right away
    this.formDirective().resetForm();
  }
}
