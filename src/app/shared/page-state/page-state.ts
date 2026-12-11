import { Component, effect, input, output, signal } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';

/**
 * One place for the three states every data page has besides "ready":
 * loading (spinner), error (message + Retry) and empty (message + optional action).
 * When nothing applies, the page's own content (<ng-content>) is shown.
 *
 * Usage:
 *   <app-page-state [loading]="store.loading()" [error]="store.error()" [empty]="store.isEmpty()"
 *                   emptyText="No vehicles yet." (retry)="store.reload()">
 *     ...the real content...
 *   </app-page-state>
 */
@Component({
  selector: 'app-page-state',
  imports: [MatProgressSpinnerModule, MatButtonModule, MatIconModule],
  templateUrl: './page-state.html',
  styleUrl: './page-state.scss',
})
export class PageState {
  readonly loading = input(false);
  readonly error = input<string | null>(null);
  readonly empty = input(false);
  readonly emptyText = input('Nothing here yet.');
  readonly retry = output<void>();

  /** The free backend sleeps when idle; after a few seconds of loading we explain the wait. */
  protected readonly slow = signal(false);
  static slowAfterMs = 5000; // not readonly: tests shorten it

  constructor() {
    effect((onCleanup) => {
      this.slow.set(false);
      if (!this.loading()) {
        return;
      }
      const timer = setTimeout(() => this.slow.set(true), PageState.slowAfterMs);
      onCleanup(() => clearTimeout(timer));
    });
  }
}
