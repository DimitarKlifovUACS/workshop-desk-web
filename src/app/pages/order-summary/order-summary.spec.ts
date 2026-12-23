import { TestBed } from '@angular/core/testing';
import { Title } from '@angular/platform-browser';
import { provideRouter } from '@angular/router';
import { of } from 'rxjs';
import { WorkshopApi } from '../../core/api/workshop-api';
import { OrderStatus } from '../../core/models';
import { OrderSummary } from './order-summary';

describe('OrderSummary page', () => {
  async function render(status: OrderStatus) {
    const api = {
      getOrder: () =>
        of({
          id: 4,
          status,
          createdAt: '2026-12-01T10:00:00',
          completedAt: status === 'COMPLETED' ? '2026-12-02T10:00:00' : null,
          vehicleId: 1,
          licensePlate: 'ABC-123',
        }),
      getOrderWorkItems: () =>
        of([{ id: 1, description: 'Replace brake pads', mechanicName: 'Andrej', status: 'DONE' }]),
      getOrderParts: () => of([{ id: 1, name: 'Brake pads', quantity: 4, unitPrice: 50 }]),
      getVehicle: () => of({ id: 1, ownerName: 'Ana', make: 'BMW', model: '320i', year: 2020 }),
    };
    TestBed.configureTestingModule({
      imports: [OrderSummary],
      providers: [provideRouter([]), { provide: WorkshopApi, useValue: api }],
    });
    const fixture = TestBed.createComponent(OrderSummary);
    fixture.componentRef.setInput('id', '4');
    await fixture.whenStable();
    return fixture.nativeElement as HTMLElement;
  }

  it('shows the customer, vehicle, work, parts and total', async () => {
    const element = await render('COMPLETED');

    expect(element.querySelector('.details')?.textContent).toContain('Ana');
    expect(element.querySelector('.details')?.textContent).toContain('BMW 320i (2020)');
    expect(element.querySelector('.work tbody')?.textContent).toContain('Replace brake pads');
    expect(element.querySelector('.parts tbody')?.textContent).toContain('€50.00');
    expect(element.querySelector('.total')?.textContent).toContain('€200.00');
    expect(TestBed.inject(Title).getTitle()).toBe('Order 4 - ABC-123');
  });

  it('warns that an open order is not final, but not a completed one', async () => {
    expect((await render('OPEN')).querySelector('.not-final')).not.toBeNull();
    TestBed.resetTestingModule();
    expect((await render('COMPLETED')).querySelector('.not-final')).toBeNull();
  });

  it('opens the browser print window', async () => {
    const print = vi.fn();
    vi.stubGlobal('print', print);
    const element = await render('COMPLETED');

    element.querySelector<HTMLButtonElement>('.print-button')?.click();

    expect(print).toHaveBeenCalled();
    vi.unstubAllGlobals();
  });
});
