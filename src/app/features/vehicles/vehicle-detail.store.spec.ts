import { HttpErrorResponse } from '@angular/common/http';
import { TestBed } from '@angular/core/testing';
import { of, throwError } from 'rxjs';
import { WorkshopApi } from '../../core/api/workshop-api';
import { ServiceOrder, Vehicle } from '../../core/models';
import { VehicleDetailStore } from './vehicle-detail.store';

const vehicle: Vehicle = {
  id: 1,
  licensePlate: 'ABC-123',
  ownerName: 'Dimitar Klifov',
  make: 'BMW',
  model: '320i',
  year: 2020,
  old: false,
};
const order = (id: number, status: ServiceOrder['status'] = 'OPEN'): ServiceOrder => ({
  id,
  status,
  createdAt: '2026-12-01T10:00:00',
  completedAt: null,
  vehicleId: 1,
  licensePlate: 'ABC-123',
});

describe('VehicleDetailStore', () => {
  let api: Record<string, ReturnType<typeof vi.fn>>;

  beforeEach(() => {
    api = {
      getVehicle: vi.fn(() => of(vehicle)),
      getVehicleOrders: vi.fn(() => of([order(4), order(1, 'COMPLETED')])),
      openOrder: vi.fn(() => of(order(9))),
    };
    TestBed.configureTestingModule({
      providers: [VehicleDetailStore, { provide: WorkshopApi, useValue: api }],
    });
  });

  it('loads the vehicle and its orders together', () => {
    const store = TestBed.inject(VehicleDetailStore);
    store.load(1);

    expect(store.loading()).toBe(false);
    expect(store.vehicle()).toEqual(vehicle);
    expect(store.orders().map((o) => o.id)).toEqual([4, 1]);
  });

  it('says the vehicle was not found on 404', () => {
    api['getVehicle'].mockReturnValue(throwError(() => new HttpErrorResponse({ status: 404 })));
    const store = TestBed.inject(VehicleDetailStore);
    store.load(99);

    expect(store.error()).toContain('not found');
    expect(store.vehicle()).toBeNull();
  });

  it('does not call the API for an id that is not a number', () => {
    const store = TestBed.inject(VehicleDetailStore);
    store.load(Number('abc'));

    expect(store.error()).toContain('not found');
    expect(api['getVehicle']).not.toHaveBeenCalled();
  });

  it('adds a newly opened order at the top of the history', () => {
    const store = TestBed.inject(VehicleDetailStore);
    store.load(1);

    store.openOrder().subscribe();

    expect(api['openOrder']).toHaveBeenCalledWith(1);
    expect(store.orders().map((o) => o.id)).toEqual([9, 4, 1]);
    expect(store.opening()).toBe(false);
  });
});
