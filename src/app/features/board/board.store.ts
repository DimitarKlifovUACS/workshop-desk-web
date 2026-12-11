import { DestroyRef, Injectable, computed, inject, signal } from '@angular/core';
import { Subscription } from 'rxjs';
import { ApiError, toApiError } from '../../core/api/api-error';
import { WorkshopApi } from '../../core/api/workshop-api';
import { WorkItem, WorkItemStatus } from '../../core/models';

/**
 * State of the workshop board: every work item of every OPEN order, grouped by status.
 *
 * Moving a card is OPTIMISTIC: the card moves at once, the API is called in the background,
 * and if the API refuses (409 because the order was completed elsewhere, network error, ...)
 * the card is ROLLED BACK to where it was and the error is reported through `onMoveFailed`.
 *
 * Every move of a card gets a version number. When an answer arrives, it only counts if no newer
 * move of the same card happened meanwhile; so a late failure of an old move never undoes a newer one.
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

  private readonly versions = new Map<number, number>();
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
    const from = item.status;
    const version = (this.versions.get(id) ?? 0) + 1;
    this.versions.set(id, version);

    // 1. Optimistic: show the new status right away
    this.setStatus(id, to);
    this.setSaving(id, true);

    // 2. Save in the background
    this.api.changeWorkItemStatus(id, to).subscribe({
      next: (saved) => {
        if (this.versions.get(id) !== version) {
          return; // a newer move of this card is on its way; its answer decides
        }
        this.items.update((items) =>
          items.map((candidate) => (candidate.id === id ? saved : candidate)),
        );
        this.setSaving(id, false);
      },
      error: (error: unknown) => {
        if (this.versions.get(id) !== version) {
          return; // a newer move already replaced this one: do not roll it back
        }
        // 3. Rollback: put the card back where it was and tell the page why
        this.setStatus(id, from);
        this.setSaving(id, false);
        this.onMoveFailed(toApiError(error), { ...item, status: from });
      },
    });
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
