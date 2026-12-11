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
import { NewWorkItem } from '../../../core/models';

/** Small inline form to add a work item to an order. Rules match the API (hours >= 0.1). */
@Component({
  selector: 'app-work-item-form',
  imports: [
    ReactiveFormsModule,
    MatFormFieldModule,
    MatInputModule,
    MatButtonModule,
    MatIconModule,
  ],
  templateUrl: './work-item-form.html',
  styleUrl: './work-item-form.scss',
})
export class WorkItemForm {
  readonly saving = input(false);
  /** The <form [formGroup]> directive: it remembers whether the form was submitted. */
  private readonly formDirective = viewChild.required(FormGroupDirective);

  readonly submitted = output<NewWorkItem>();

  protected readonly form = inject(NonNullableFormBuilder).group({
    description: ['', [Validators.required, Validators.maxLength(200)]],
    mechanicName: ['', [Validators.required, Validators.maxLength(100)]],
    estimatedHours: [1, [Validators.required, Validators.min(0.1), Validators.max(100)]],
  });

  protected submit(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    const value = this.form.getRawValue();
    this.submitted.emit({
      description: value.description.trim(),
      mechanicName: value.mechanicName.trim(),
      estimatedHours: Number(value.estimatedHours),
    });
  }

  /** Called by the page after the work item was saved. */
  reset(): void {
    // resetForm() also clears the "submitted" flag; form.reset() alone would leave it set,
    // and Material would then show "required" errors on the empty fields right away
    this.formDirective().resetForm();
  }
}
