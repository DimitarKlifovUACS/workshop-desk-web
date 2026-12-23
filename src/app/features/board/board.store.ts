import { DestroyRef, Injectable, computed, inject, signal } from '@angular/core';
import { Subscription } from 'rxjs';
import { ApiError, toApiError } from '../../core/api/api-error';
import { WorkshopApi } from '../../core/api/workshop-api';
import { WorkItem, WorkItemStatus } from '../../core/models';

/** A card whose move is being saved. */
interface PendingMove {
  /** The card as the server last confirmed it: the place to roll back to. */
  confirmed: WorkItem;
  /** Where the user put the card last. */
  wanted: WorkItemStatus;
}

/**
 * State of the workshop board: every work item of every OPEN order, grouped by status.
 *
 * Moving a card is OPTIMISTIC: the card moves at once, the API is called in the background,
 * and if the API refuses (409 because the order was completed elsewhere, network error, ...)
 * the card is ROLLED BACK to the last status the server confirmed, and the error is reported
 * through `onMoveFailed`.
 *
 * A card can be moved again while its previous move is still being saved. Moves of one card are saved
 * one after the other, so they reach the server in the right order. The rollback never uses the column
 * the card happened to be in on screen: that one may never have been saved.
 */
@Injectable()
export class BoardStore {
  private readonly api = inject(WorkshopApi);

  readonly items = signal<WorkItem[]>([]);
  readonly loading = signal(true);
  readonly error = signal<string | null>(null);
  /** Ids of cards whose move is still being saved (the board shows them as "saving"). */
  readonly saving = signal<ReadonlySet<number>>(new Set());

  readonly todo = computed(() => this.byStatus('TODO'));
  readonly inProgress = computed(() => this.byStatus('IN_PROGRESS'));
  readonly done = computed(() => this.byStatus('DONE'));
  readonly isEmpty = computed(() => !this.loading() && !this.error() && this.items().length === 0);

  /** Set by the page: called with the error and the card when a move had to be rolled back. */
  onMoveFailed: (error: ApiError, item: WorkItem) => void = () => {};

  private readonly pending = new Map<number, PendingMove>();
  private request?: Subscription;

  constructor() {
    inject(DestroyRef).onDestroy(() => this.request?.unsubscribe());
  }

  load(): void {
    this.request?.unsubscribe();
    this.loading.set(true);
    this.error.set(null);
    this.request = this.api.getBoardWorkItems('OPEN').subscribe({
      next: (items) => {
        this.items.set(items);
        this.loading.set(false);
      },
      error: (error: unknown) => {
        this.error.set(toApiError(error).message);
        this.loading.set(false);
      },
    });
  }

  move(id: number, to: WorkItemStatus): void {
    const item = this.items().find((candidate) => candidate.id === id);
    if (!item || item.status === to) {
      return;
    }
    this.setStatus(id, to); // optimistic: show the new status right away

    const pending = this.pending.get(id);
    if (pending) {
      pending.wanted = to; // still saving the previous move; this one is saved right after it
      return;
    }
    this.pending.set(id, { confirmed: item, wanted: to });
    this.setSaving(id, true);
    this.save(id);
  }

  /** Sends the wanted status of a card to the API and handles the answer. */
  private save(id: number): void {
    const move = this.pending.get(id);
    if (!move) {
      return;
    }
    const sent = move.wanted;
    this.api.changeWorkItemStatus(id, sent).subscribe({
      next: (saved) => {
        move.confirmed = saved;
        this.settle(id, move, sent);
      },
      error: (error: unknown) => this.settle(id, move, sent, error),
    });
  }

  /** After an answer: save a newer move if there is one, otherwise show what the server confirmed. */
  private settle(id: number, move: PendingMove, sent: WorkItemStatus, error?: unknown): void {
    const movedAgain = move.wanted !== sent;
    if (movedAgain && move.wanted !== move.confirmed.status) {
      this.save(id);
      return;
    }

    // Finished. After a failure this is the rollback, because `confirmed` did not change.
    this.pending.delete(id);
    this.setSaving(id, false);
    this.items.update((items) => items.map((item) => (item.id === id ? move.confirmed : item)));
    if (error !== undefined && !movedAgain) {
      this.onMoveFailed(toApiError(error), move.confirmed);
    }
  }

  private byStatus(status: WorkItemStatus): WorkItem[] {
    return this.items().filter((item) => item.status === status);
  }

  private setStatus(id: number, status: WorkItemStatus): void {
    this.items.update((items) =>
      items.map((item) => (item.id === id ? { ...item, status } : item)),
    );
  }

  private setSaving(id: number, saving: boolean): void {
    this.saving.update((ids) => {
      const next = new Set(ids);
      if (saving) {
        next.add(id);
      } else {
        next.delete(id);
      }
      return next;
    });
  }
}
