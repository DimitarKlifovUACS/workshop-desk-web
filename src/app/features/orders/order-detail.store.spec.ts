import { HttpErrorResponse } from '@angular/common/http';
import { TestBed } from '@angular/core/testing';
import { of, throwError } from 'rxjs';
import { WorkshopApi } from '../../core/api/workshop-api';
import { Part, ServiceOrder, WorkItem, WorkItemStatus } from '../../core/models';
import { OrderDetailStore } from './order-detail.store';

const order = (status: ServiceOrder['status'] = 'OPEN'): ServiceOrder => ({
  id: 4,
  status,
  createdAt: '2026-12-01T10:00:00',
  completedAt: status === 'COMPLETED' ? '2026-12-02T10:00:00' : null,
  vehicleId: 1,
  licensePlate: 'ABC-123',
});
const item = (id: number, status: WorkItemStatus, hours = 1): WorkItem => ({
  id,
  description: `Job ${id}`,
  estimatedHours: hours,
  mechanicName: 'Stefan',
  status,
  orderId: 4,
  licensePlate: 'ABC-123',
});
const part = (id: number, quantity: number, unitPrice: number): Part => ({
  id,
  name: `Part ${id}`,
  quantity,
  unitPrice,
});

describe('OrderDetailStore', () => {
  let api: Record<string, ReturnType<typeof vi.fn>>;

  function setup(items: WorkItem[], parts: Part[] = [], status: ServiceOrder['status'] = 'OPEN') {
    api = {
      getOrder: vi.fn(() => of(order(status))),
      getOrderWorkItems: vi.fn(() => of(items)),
      getOrderParts: vi.fn(() => of(parts)),
      changeWorkItemStatus: vi.fn((id: number, to: WorkItemStatus) => of(item(id, to))),
      completeOrder: vi.fn(() => of(order('COMPLETED'))),
      addPart: vi.fn(() => of(part(9, 1, 10))),
      deletePart: vi.fn(() => of(undefined)),
    };
    TestBed.configureTestingModule({
      providers: [OrderDetailStore, { provide: WorkshopApi, useValue: api }],
    });
    const store = TestBed.inject(OrderDetailStore);
    store.load(4);
    return store;
  }

  it('loads the order, its work items and parts together', () => {
    const store = setup([item(1, 'TODO')], [part(1, 2, 45)]);
    expect(store.loading()).toBe(false);
    expect(store.order()?.id).toBe(4);
    expect(store.workItems().length).toBe(1);
    expect(store.parts().length).toBe(1);
  });

  it('adds up the parts total and the estimated hours', () => {
    const store = setup(
      [item(1, 'TODO', 1.5), item(2, 'DONE', 0.5)],
      [part(1, 2, 45), part(2, 5, 12)],
    );
    expect(store.partsTotal()).toBe(150);
    expect(store.totalHours()).toBe(2);
  });

  it('cannot complete while a work item is not DONE (the completion rule)', () => {
    const store = setup([item(1, 'DONE'), item(2, 'IN_PROGRESS'), item(3, 'TODO')]);
    expect(store.canComplete()).toBe(false);
    expect(store.unfinishedItems().map((i) => i.id)).toEqual([2, 3]);
  });

  it('can complete once every work item is DONE', () => {
    const store = setup([item(1, 'IN_PROGRESS')]);
    store.moveWorkItem(1, 'DONE').subscribe();

    expect(store.workItems()[0].status).toBe('DONE');
    expect(store.canComplete()).toBe(true);
  });

  it('a completed order is locked and cannot be completed again', () => {
    const store = setup([item(1, 'DONE')]);
    store.complete().subscribe();

    expect(store.isLocked()).toBe(true);
    expect(store.canComplete()).toBe(false);
  });

  it('updates the parts list after adding and deleting', () => {
    const store = setup([], [part(1, 2, 45)]);
    store.addPart({ name: 'Wiper', quantity: 1, unitPrice: 10 }).subscribe();
    expect(store.parts().map((p) => p.id)).toEqual([1, 9]);

    store.deletePart(1).subscribe();
    expect(store.parts().map((p) => p.id)).toEqual([9]);
  });

  it('says the order was not found on 404', () => {
    TestBed.configureTestingModule({
      providers: [
        OrderDetailStore,
        {
          provide: WorkshopApi,
          useValue: {
            getOrder: () => throwError(() => new HttpErrorResponse({ status: 404 })),
            getOrderWorkItems: () => of([]),
            getOrderParts: () => of([]),
          },
        },
      ],
    });
    const store = TestBed.inject(OrderDetailStore);
    store.load(99);
    expect(store.error()).toContain('not found');
  });
});
