import { DatePipe } from '@angular/common';
import { Component, effect, inject, input, untracked } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { Title } from '@angular/platform-browser';
import { RouterLink } from '@angular/router';
import { WorkItemStatus } from '../../core/models';
import { OrderSummaryStore } from '../../features/orders/order-summary.store';
import { MoneyTotal } from '../../shared/money-total/money-total';
import { PageState } from '../../shared/page-state/page-state';

/** Plain text instead of StatusBadge: its colours are made for the dark theme, not for white paper. */
const STATUS_TEXT: Record<WorkItemStatus, string> = {
  TODO: 'To do',
  IN_PROGRESS: 'In progress',
  DONE: 'Done',
};

/**
 * /orders/:id/print — the order on one white page for the customer, to print or save as PDF.
 * It is outside the Shell, so there is no menu or top bar to hide when printing.
 */
@Component({
  selector: 'app-order-summary',
  imports: [DatePipe, RouterLink, MatButtonModule, MatIconModule, MoneyTotal, PageState],
  providers: [OrderSummaryStore],
  templateUrl: './order-summary.html',
  styleUrl: './order-summary.scss',
})
export class OrderSummary {
  readonly id = input.required<string>();

  protected readonly store = inject(OrderSummaryStore);
  private readonly title = inject(Title);

  protected readonly statusText = STATUS_TEXT;

  constructor() {
    effect(() => {
      const id = Number(this.id());
      untracked(() => this.store.load(id));
    });

    // The browser suggests the tab title as the PDF file name
    effect(() => {
      const order = this.store.summary()?.order;
      if (order) {
        this.title.setTitle(`Order ${order.id} - ${order.licensePlate}`);
      }
    });
  }

  protected print(): void {
    window.print();
  }
}
