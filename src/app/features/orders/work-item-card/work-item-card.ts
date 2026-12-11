import { Component, computed, input, output } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatTooltipModule } from '@angular/material/tooltip';
import { RouterLink } from '@angular/router';
import { WorkItem, WorkItemStatus } from '../../../core/models';
import { StatusBadge } from '../../../shared/status-badge/status-badge';

/** The order of the board's columns. */
export const WORK_ITEM_FLOW: WorkItemStatus[] = ['TODO', 'IN_PROGRESS', 'DONE'];

const STATUS_NAMES: Record<WorkItemStatus, string> = {
  TODO: 'To do',
  IN_PROGRESS: 'In progress',
  DONE: 'Done',
};

/**
 * One work item as a card: description, mechanic, hours and status, with buttons to move it
 * one step back or forward (TODO -> IN_PROGRESS -> DONE) and to delete it.
 * Used on the order page and on the workshop board (where the arrows are the keyboard alternative to dragging).
 */
@Component({
  selector: 'app-work-item-card',
  imports: [RouterLink, MatButtonModule, MatIconModule, MatTooltipModule, StatusBadge],
  templateUrl: './work-item-card.html',
  styleUrl: './work-item-card.scss',
})
export class WorkItemCard {
  readonly item = input.required<WorkItem>();
  readonly locked = input(false); // completed order: nothing can change
  readonly showPlate = input(false); // on the board, show which car the work is for (links to the order)
  readonly allowDelete = input(true); // the board only moves cards; deleting is done on the order page

  readonly moveTo = output<WorkItemStatus>();
  readonly remove = output<void>();

  private readonly position = computed(() => WORK_ITEM_FLOW.indexOf(this.item().status));
  protected readonly previous = computed(() => WORK_ITEM_FLOW[this.position() - 1] ?? null);
  protected readonly next = computed(() => WORK_ITEM_FLOW[this.position() + 1] ?? null);

  protected statusName(status: WorkItemStatus): string {
    return STATUS_NAMES[status];
  }
}
