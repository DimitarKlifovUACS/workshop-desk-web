import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { PageState } from './page-state';

// A small host page, so the test uses PageState the way real pages do (with projected content)
@Component({
  imports: [PageState],
  template: `
    <app-page-state
      [loading]="loading()"
      [error]="error()"
      [empty]="empty()"
      emptyText="No vehicles yet."
      (retry)="retries = retries + 1"
    >
      <p class="content">real content</p>
    </app-page-state>
  `,
})
class Host {
  loading = signal(false);
  error = signal<string | null>(null);
  empty = signal(false);
  retries = 0;
}

describe('PageState', () => {
  async function render(change: (host: Host) => void = () => {}) {
    const fixture = TestBed.createComponent(Host);
    change(fixture.componentInstance);
    await fixture.whenStable();
    return { fixture, element: fixture.nativeElement as HTMLElement };
  }

  it('shows the content when there is nothing to report', async () => {
    const { element } = await render();
    expect(element.querySelector('.content')).not.toBeNull();
  });

  it('shows a spinner instead of the content while loading', async () => {
    const { element } = await render((host) => host.loading.set(true));
    expect(element.querySelector('mat-spinner')).not.toBeNull();
    expect(element.textContent).toContain('Loading…');
    expect(element.querySelector('.content')).toBeNull();
  });

  it('explains the wait when loading takes long (sleeping server)', async () => {
    const original = PageState.slowAfterMs;
    PageState.slowAfterMs = 20; // instead of 5 seconds
    try {
      const { fixture, element } = await render((host) => host.loading.set(true));
      expect(element.textContent).not.toContain('Waking up the server');

      await new Promise((resolve) => setTimeout(resolve, 50));
      await fixture.whenStable();
      expect(element.textContent).toContain('Waking up the server');
    } finally {
      PageState.slowAfterMs = original;
    }
  });

  it('shows the error with a retry button that emits retry', async () => {
    const { fixture, element } = await render((host) => host.error.set('Cannot reach the server.'));
    expect(element.querySelector('[role="alert"]')?.textContent).toContain('Cannot reach the server.');

    element.querySelector('button')?.click();
    expect(fixture.componentInstance.retries).toBe(1);
  });

  it('shows the empty message', async () => {
    const { element } = await render((host) => host.empty.set(true));
    expect(element.textContent).toContain('No vehicles yet.');
    expect(element.querySelector('.content')).toBeNull();
  });
});
