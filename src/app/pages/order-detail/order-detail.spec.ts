import { computed, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { of } from 'rxjs';
import { Part, ServiceOrder, WorkItem, WorkItemStatus } from '../../core/models';
import { OrderDetailStore } from '../../features/orders/order-detail.store';
import { OrderDetail } from './order-detail';

const order = (status: ServiceOrder['status']): ServiceOrder => ({
  id: 4,
  status,
  createdAt: '2026-12-01T10:00:00',
  completedAt: status === 'COMPLETED' ? '2026-12-02T10:00:00' : null,
  vehicleId: 1,
  licensePlate: 'ABC-123',
});
const item = (id: number, description: string, status: WorkItemStatus): WorkItem => ({
  id,
  description,
  estimatedHours: 1,
  mechanicName: 'Stefan',
  status,
  orderId: 4,
  licensePlate: 'ABC-123',
});
const parts: Part[] = [{ id: 1, name: 'Brake pads', quantity: 2, unitPrice: 45 }];

/** A fake store with the same signals and computed rules as the real one. */
function fakeStore(status: ServiceOrder['status'], items: WorkItem[]) {
  const orderSignal = signal(order(status));
  const workItems = signal(items);
  const isLocked = computed(() => orderSignal().status === 'COMPLETED');
  const unfinishedItems = computed(() => workItems().filter((i) => i.status !== 'DONE'));
  return {
    order: orderSignal,
    workItems,
    parts: signal(parts),
    loading: signal(false),
    error: signal<string | null>(null),
    isLocked,
    unfinishedItems,
    canComplete: computed(() => !isLocked() && unfinishedItems().length === 0),
    partsTotal: computed(() => 90),
    totalHours: computed(() => items.length),
    load: vi.fn(),
    reload: vi.fn(),
    complete: vi.fn(() => of(order('COMPLETED'))),
  };
}

describe('OrderDetail page', () => {
  async function render(store: ReturnType<typeof fakeStore>) {
    TestBed.configureTestingModule({ imports: [OrderDetail], providers: [provideRouter([])] });
    TestBed.overrideComponent(OrderDetail, {
      set: { providers: [{ provide: OrderDetailStore, useValue: store }] },
    });
    const fixture = TestBed.createComponent(OrderDetail);
    fixture.componentRef.setInput('id', '4');
    await fixture.whenStable();
    const element = fixture.nativeElement as HTMLElement;
    const completeButton = () =>
      Array.from(element.querySelectorAll('button')).find((b) =>
        b.textContent?.includes('Complete order'),
      );
    return { element, completeButton };
  }

  it('explains which work blocks completion and disables the button', async () => {
    const { element, completeButton } = await render(
      fakeStore('OPEN', [
        item(1, 'Oil change', 'DONE'),
        item(2, 'Replace timing belt', 'IN_PROGRESS'),
      ]),
    );

    expect(completeButton()?.disabled).toBe(true);
    expect(element.querySelector('#complete-hint')?.textContent).toContain(
      '1 work item is not done',
    );
    expect(element.querySelector('#complete-hint')?.textContent).toContain('Replace timing belt');
  });

  it('allows completing when all work is done, after confirming', async () => {
    const store = fakeStore('OPEN', [item(1, 'Oil change', 'DONE')]);
    const { element, completeButton } = await render(store);

    expect(element.querySelector('#complete-hint')?.textContent).toContain('All work is done');
    completeButton()?.click();
    await new Promise((resolve) => setTimeout(resolve));
    const dialogs = document.querySelectorAll('mat-dialog-container');
    const confirm = Array.from(dialogs[dialogs.length - 1].querySelectorAll('button')).find((b) =>
      b.textContent?.includes('Complete order'),
    );
    confirm?.click();
    await new Promise((resolve) => setTimeout(resolve, 300));

    expect(store.complete).toHaveBeenCalled();
  });

  it('shows a completed order as locked, without any way to change it', async () => {
    const { element, completeButton } = await render(
      fakeStore('COMPLETED', [item(1, 'Oil change', 'DONE')]),
    );

    expect(element.textContent).toContain('This order is completed');
    expect(completeButton()).toBeUndefined();
    expect(element.querySelector('app-work-item-form')).toBeNull();
    expect(element.querySelector('app-part-form')).toBeNull();
    expect(element.querySelector('button[aria-label="Delete Brake pads"]')).toBeNull();
  });

  it('links to the printable summary, also when the order is locked', async () => {
    for (const status of ['OPEN', 'COMPLETED'] as const) {
      TestBed.resetTestingModule();
      const { element } = await render(fakeStore(status, []));
      expect(element.querySelector('.print-order')?.getAttribute('href')).toBe('/orders/4/print');
    }
  });

  it('shows the parts with their line totals', async () => {
    const { element } = await render(fakeStore('OPEN', []));
    const row = element.querySelector('table.parts tbody tr');
    expect(row?.textContent).toContain('Brake pads');
    expect(row?.textContent).toContain('€90.00');
  });
});
