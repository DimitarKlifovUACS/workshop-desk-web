import {
  CdkDrag,
  CdkDragDrop,
  CdkDragPlaceholder,
  CdkDropList,
  CdkDropListGroup,
} from '@angular/cdk/drag-drop';
import { Component, inject } from '@angular/core';
import { MatIconModule } from '@angular/material/icon';
import { MatSnackBar } from '@angular/material/snack-bar';
import { RouterLink } from '@angular/router';
import { WorkItem, WorkItemStatus } from '../../core/models';
import { BoardStore } from '../../features/board/board.store';
import { WorkItemCard } from '../../features/orders/work-item-card/work-item-card';
import { PageState } from '../../shared/page-state/page-state';

interface Column {
  status: WorkItemStatus;
  title: string;
  items: () => WorkItem[];
}

/**
 * /board — the workshop board: every work item of every open order in three columns.
 * Drag a card to another column (CDK drag-drop) or use its arrow buttons (keyboard alternative).
 * Moves are optimistic with rollback; see BoardStore.
 */
@Component({
  selector: 'app-board',
  imports: [
    CdkDropListGroup,
    CdkDropList,
    CdkDrag,
    CdkDragPlaceholder,
    RouterLink,
    MatIconModule,
    PageState,
    WorkItemCard,
  ],
  providers: [BoardStore],
  templateUrl: './board.html',
  styleUrl: './board.scss',
})
export class Board {
  protected readonly store = inject(BoardStore);
  private readonly snackBar = inject(MatSnackBar);

  protected readonly columns: Column[] = [
    { status: 'TODO', title: 'To do', items: this.store.todo },
    { status: 'IN_PROGRESS', title: 'In progress', items: this.store.inProgress },
    { status: 'DONE', title: 'Done', items: this.store.done },
  ];

  constructor() {
    this.store.onMoveFailed = (error, item) => {
      this.snackBar.open(`"${item.description}" was moved back: ${error.message}`, 'OK', {
        duration: 6000,
      });
      if (error.status === 409 || error.status === 404) {
        this.store.load(); // the order changed elsewhere (completed or deleted): show the real board
      }
    };
    this.store.load();
  }

  /** A card was dropped: if it landed in another column, change its status. */
  protected drop(event: CdkDragDrop<WorkItemStatus, WorkItemStatus, WorkItem>): void {
    if (event.previousContainer !== event.container) {
      this.store.move(event.item.data.id, event.container.data);
    }
  }
}
