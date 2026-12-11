import { HttpErrorResponse } from '@angular/common/http';
import { TestBed } from '@angular/core/testing';
import { Observable, of, throwError } from 'rxjs';
import { VehicleQuery, WorkshopApi } from '../../core/api/workshop-api';
import { Page, Vehicle } from '../../core/models';
import { VehiclesStore } from './vehicles.store';

const bmw: Vehicle = {
  id: 1,
  licensePlate: 'ABC-123',
  ownerName: 'Dimitar Klifov',
  make: 'BMW',
  model: '320i',
  year: 2020,
  old: false,
};

function page(content: Vehicle[], totalElements = content.length): Page<Vehicle> {
  return { content, page: 0, size: 10, totalElements, totalPages: 1 };
}

/** Lets the store's effects run and its 300 ms debounce pass. */
async function settle(): Promise<void> {
  TestBed.tick();
  await new Promise((resolve) => setTimeout(resolve, 350));
}

describe('VehiclesStore', () => {
  let getVehicles: ReturnType<typeof vi.fn<(query: VehicleQuery) => Observable<Page<Vehicle>>>>;

  beforeEach(() => {
    getVehicles = vi.fn(() => of(page([bmw], 3)));
    TestBed.configureTestingModule({
      providers: [{ provide: WorkshopApi, useValue: { getVehicles } }],
    });
  });

  it('loads the first page on start', async () => {
    const store = TestBed.inject(VehiclesStore);
    expect(store.loading()).toBe(true);

    await settle();

    expect(store.loading()).toBe(false);
    expect(store.vehicles()).toEqual([bmw]);
    expect(store.total()).toBe(3);
    expect(getVehicles).toHaveBeenCalledWith({ search: '', page: 0, size: 10, sort: 'licensePlate,asc' });
  });

  it('waits for the user to stop typing and sends one request for the final text', async () => {
    const store = TestBed.inject(VehiclesStore);
    await settle();
    getVehicles.mockClear();

    store.setSearch('b');
    TestBed.tick();
    store.setSearch('bm');
    TestBed.tick();
    store.setSearch('bmw ');
    await settle();

    expect(getVehicles).toHaveBeenCalledTimes(1);
    expect(getVehicles).toHaveBeenCalledWith(expect.objectContaining({ search: 'bmw', page: 0 }));
  });

  it('a new search goes back to the first page', async () => {
    const store = TestBed.inject(VehiclesStore);
    store.setPage(2, 10);
    store.setSearch('audi');
    expect(store.pageIndex()).toBe(0);
  });

  it('shows the error message when the request fails, and retries on reload', async () => {
    getVehicles.mockReturnValueOnce(throwError(() => new HttpErrorResponse({ status: 0 })));
    const store = TestBed.inject(VehiclesStore);
    await settle();

    expect(store.error()).toContain('Cannot reach the server');
    expect(store.loading()).toBe(false);

    store.reload();
    await settle();

    expect(store.error()).toBeNull();
    expect(store.vehicles()).toEqual([bmw]);
  });

  it('reloads the list after creating or deleting a vehicle', async () => {
    const api = TestBed.inject(WorkshopApi) as unknown as Record<string, unknown>;
    api['createVehicle'] = vi.fn(() => of(bmw));
    api['deleteVehicle'] = vi.fn(() => of(undefined));
    const store = TestBed.inject(VehiclesStore);
    await settle();
    getVehicles.mockClear();

    store.createVehicle({ licensePlate: 'NEW-1', ownerName: 'A', make: 'B', model: 'C', year: 2020 }).subscribe();
    await settle();
    expect(getVehicles).toHaveBeenCalledTimes(1);

    store.deleteVehicle(1).subscribe();
    await settle();
    expect(getVehicles).toHaveBeenCalledTimes(2);
  });

  it('is empty only after loading finished without results', async () => {
    getVehicles.mockReturnValue(of(page([])));
    const store = TestBed.inject(VehiclesStore);
    expect(store.isEmpty()).toBe(false); // still loading

    await settle();
    expect(store.isEmpty()).toBe(true);
  });
});
