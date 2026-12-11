import { TestBed } from '@angular/core/testing';
import { of } from 'rxjs';
import { WorkshopApi } from '../../core/api/workshop-api';
import { ServiceOrder, WorkItem, WorkItemStatus } from '../../core/models';
import { DashboardStore } from './dashboard.store';

const order = (id: number): ServiceOrder => ({
  id,
  status: 'OPEN',
  createdAt: '2026-12-01T10:00:00',
  completedAt: null,
  vehicleId: 1,
  licensePlate: 'ABC-123',
});
const item = (id: number, status: WorkItemStatus): WorkItem => ({
  id,
  description: `Job ${id}`,
  estimatedHours: 1,
  mechanicName: 'Stefan',
  status,
  orderId: 1,
  licensePlate: 'ABC-123',
});

describe('DashboardStore', () => {
  it('loads all four figures together', () => {
    const now = new Date();
    const getVehicles = vi.fn(() =>
      of({ content: [], page: 0, size: 1, totalElements: 7, totalPages: 7 }),
    );
    TestBed.configureTestingModule({
      providers: [
        DashboardStore,
        {
          provide: WorkshopApi,
          useValue: {
            getVehicles,
            getOrders: () => of([1, 2, 3, 4, 5, 6].map(order)),
            getBoardWorkItems: () =>
              of([item(1, 'IN_PROGRESS'), item(2, 'TODO'), item(3, 'TODO'), item(4, 'DONE')]),
            getRevenueByMonth: () =>
              of([{ year: now.getFullYear(), month: now.getMonth() + 1, totalRevenue: 320 }]),
          },
        },
      ],
    });
    const store = TestBed.inject(DashboardStore);
    store.load();

    expect(getVehicles).toHaveBeenCalledWith({ size: 1 }); // only the count is needed
    expect(store.vehicleCount()).toBe(7);
    expect(store.openOrders().length).toBe(6);
    expect(store.latestOpenOrders().length).toBe(5);
    expect(store.inProgressCount()).toBe(1);
    expect(store.waitingCount()).toBe(2);
    expect(store.revenueThisMonth()).toBe(320);
    expect(store.months().length).toBe(6);
    expect(store.loading()).toBe(false);
  });
});
