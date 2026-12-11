import { Component, computed, input } from '@angular/core';
import { OrderStatus, WorkItemStatus } from '../../core/models';

type Status = OrderStatus | WorkItemStatus;

/** Each status has a fixed colour (see "Design" in CLAUDE.md) and is always shown with a readable label. */
const STATUSES: Record<Status, { label: string; tone: string }> = {
  OPEN: { label: 'Open', tone: 'accent' },
  COMPLETED: { label: 'Completed', tone: 'success' },
  TODO: { label: 'To do', tone: 'todo' },
  IN_PROGRESS: { label: 'In progress', tone: 'warning' },
  DONE: { label: 'Done', tone: 'success' },
};

/**
 * Small coloured label for order and work-item statuses, e.g. <app-status-badge status="IN_PROGRESS" />.
 * The text label is always there, so the status is never shown by colour alone (accessibility).
 */
@Component({
  selector: 'app-status-badge',
  templateUrl: './status-badge.html',
  styleUrl: './status-badge.scss',
  host: { '[class]': '"tone-" + info().tone' },
})
export class StatusBadge {
  readonly status = input.required<Status>();
  protected readonly info = computed(() => STATUSES[this.status()]);
}
