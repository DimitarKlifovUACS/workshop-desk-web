import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { Router, provideRouter } from '@angular/router';
import { of } from 'rxjs';
import { ServiceOrder, Vehicle } from '../../core/models';
import { VehicleDetailStore } from '../../features/vehicles/vehicle-detail.store';
import { VehicleDetail } from './vehicle-detail';

const vehicle: Vehicle = {
  id: 3,
  licensePlate: 'GHI-789',
  ownerName: 'Vladimir Klifov',
  make: 'Abarth',
  model: '595',
  year: 2017,
  old: true,
};
const orders: ServiceOrder[] = [
  {
    id: 5,
    status: 'OPEN',
    createdAt: '2026-12-10T09:00:00',
    completedAt: null,
    vehicleId: 3,
    licensePlate: 'GHI-789',
  },
  {
    id: 3,
    status: 'COMPLETED',
    createdAt: '2026-11-01T09:00:00',
    completedAt: '2026-11-03T15:00:00',
    vehicleId: 3,
    licensePlate: 'GHI-789',
  },
];

describe('VehicleDetail page', () => {
  let store: {
    vehicle: ReturnType<typeof signal<Vehicle | null>>;
    orders: ReturnType<typeof signal<ServiceOrder[]>>;
    loading: ReturnType<typeof signal<boolean>>;
    error: ReturnType<typeof signal<string | null>>;
    opening: ReturnType<typeof signal<boolean>>;
    load: ReturnType<typeof vi.fn>;
    reload: ReturnType<typeof vi.fn>;
    openOrder: ReturnType<typeof vi.fn>;
  };

  async function render(id = '3') {
    const fixture = TestBed.createComponent(VehicleDetail);
    fixture.componentRef.setInput('id', id);
    await fixture.whenStable();
    return fixture.nativeElement as HTMLElement;
  }

  beforeEach(() => {
    store = {
      vehicle: signal(vehicle),
      orders: signal(orders),
      loading: signal(false),
      error: signal(null),
      opening: signal(false),
      load: vi.fn(),
      reload: vi.fn(),
      openOrder: vi.fn(() => of(orders[0])),
    };
    TestBed.configureTestingModule({ imports: [VehicleDetail], providers: [provideRouter([])] });
    // The page provides its own store; replace it with the fake one
    TestBed.overrideComponent(VehicleDetail, {
      set: { providers: [{ provide: VehicleDetailStore, useValue: store }] },
    });
  });

  it('loads the vehicle from the :id route parameter', async () => {
    await render('3');
    expect(store.load).toHaveBeenCalledWith(3);
  });

  it('shows the vehicle and links each order to its page', async () => {
    const element = await render();

    expect(element.querySelector('h2.plate')?.textContent).toContain('GHI-789');
    expect(element.textContent).toContain('Abarth 595');
    expect(element.textContent).toContain('Pre-2020');

    const links = Array.from(element.querySelectorAll('a.order'));
    expect(links.map((link) => link.getAttribute('href'))).toEqual(['/orders/5', '/orders/3']);
    expect(links[0].textContent).toContain('Open');
    expect(links[1].textContent).toContain('Completed');
  });

  it('opens a new order with the button and goes to it', async () => {
    const navigate = vi.spyOn(TestBed.inject(Router), 'navigate').mockResolvedValue(true);
    const element = await render();
    const button = Array.from(element.querySelectorAll('button')).find((b) =>
      b.textContent?.includes('Open new order'),
    );

    button?.click();
    expect(store.openOrder).toHaveBeenCalled();
    expect(navigate).toHaveBeenCalledWith(['/orders', 5]);
  });

  it('shows the error instead of the vehicle when it cannot be loaded', async () => {
    store.vehicle.set(null);
    store.error.set('This vehicle was not found. It may have been deleted.');
    const element = await render();

    expect(element.querySelector('[role="alert"]')?.textContent).toContain('not found');
    expect(element.querySelector('h2.plate')).toBeNull();
  });
});
