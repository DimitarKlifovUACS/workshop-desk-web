import { HttpErrorResponse } from '@angular/common/http';
import { TestBed } from '@angular/core/testing';
import { of, throwError } from 'rxjs';
import { WorkshopApi } from '../../core/api/workshop-api';
import { OrderSummaryStore } from './order-summary.store';

const failWith = (status: number) => throwError(() => new HttpErrorResponse({ status }));

describe('OrderSummaryStore', () => {
  let api: Record<string, ReturnType<typeof vi.fn>>;

  beforeEach(() => {
    api = {
      getOrder: vi.fn(() => of({ id: 4, vehicleId: 7, licensePlate: 'ABC-123' })),
      getOrderWorkItems: vi.fn(() => of([])),
      getOrderParts: vi.fn(() =>
        of([
          { id: 1, name: 'Brake pads', quantity: 2, unitPrice: 45 },
          { id: 2, name: 'Oil', quantity: 1, unitPrice: 30.5 },
        ]),
      ),
      getVehicle: vi.fn(() => of({ id: 7, ownerName: 'Ana' })),
    };
    TestBed.configureTestingModule({
      providers: [OrderSummaryStore, { provide: WorkshopApi, useValue: api }],
    });
  });

  it("loads the order, then its vehicle, and adds up the parts", () => {
    const store = TestBed.inject(OrderSummaryStore);
    store.load(4);

    expect(api['getVehicle']).toHaveBeenCalledWith(7);
    expect(store.summary()?.vehicle?.ownerName).toBe('Ana');
    expect(store.partsTotal()).toBe(120.5);
    expect(store.loading()).toBe(false);
  });

  it('still shows the order when its vehicle was deleted', () => {
    api['getVehicle'].mockReturnValue(failWith(404));
    const store = TestBed.inject(OrderSummaryStore);
    store.load(4);

    expect(store.error()).toBeNull();
    expect(store.summary()?.vehicle).toBeNull();
    expect(store.summary()?.order.licensePlate).toBe('ABC-123');
  });

  it('shows an error when the vehicle fails for another reason, and can retry', () => {
    api['getVehicle'].mockReturnValueOnce(failWith(500));
    const store = TestBed.inject(OrderSummaryStore);
    store.load(4);
    expect(store.error()).toBeTruthy();
    expect(store.summary()).toBeNull();

    store.reload();
    expect(store.error()).toBeNull();
    expect(store.summary()?.order.id).toBe(4);
  });

  it('says the order was not found on 404 and for an id that is not a number', () => {
    api['getOrder'].mockReturnValue(failWith(404));
    const store = TestBed.inject(OrderSummaryStore);
    store.load(99);
    expect(store.error()).toContain('not found');

    store.load(Number('abc'));
    expect(store.error()).toContain('not found');
    expect(api['getOrder']).toHaveBeenCalledTimes(1);
  });
});
