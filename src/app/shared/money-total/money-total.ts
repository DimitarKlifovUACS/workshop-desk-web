import { CurrencyPipe } from '@angular/common';
import { Component, input } from '@angular/core';

/** The currency of every amount in the app. Change it here and every price follows. */
export const APP_CURRENCY = 'EUR';

/**
 * Shows an amount of money the same way everywhere (parts table, order total, revenue tiles):
 * currency symbol, two decimals, and digits of equal width so columns of numbers line up.
 */
@Component({
  selector: 'app-money-total',
  imports: [CurrencyPipe],
  template: `
    @if (label()) {
      <span class="label">{{ label() }}</span>
    }
    <span class="amount">{{ amount() | currency: currency }}</span>
  `,
  styleUrl: './money-total.scss',
  host: { '[class.large]': 'size() === "large"' },
})
export class MoneyTotal {
  readonly amount = input.required<number>();
  readonly label = input<string>();
  readonly size = input<'normal' | 'large'>('normal');

  protected readonly currency = APP_CURRENCY;
}
