import { computed, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { of } from 'rxjs';
import { Vehicle } from '../../core/models';
import { VehiclesStore } from '../../features/vehicles/vehicles.store';
import { Vehicles } from './vehicles';

const vehicles: Vehicle[] = [
  { id: 1, licensePlate: 'ABC-123', ownerName: 'Dimitar Klifov', make: 'BMW', model: '320i', year: 2020, old: false },
  { id: 3, licensePlate: 'GHI-789', ownerName: 'Vladimir Klifov', make: 'Abarth', model: '595', year: 2017, old: true },
];

/** A fake store with the same signals the page reads, so the test controls exactly what is shown. */
function fakeStore() {
  const loading = signal(false);
  const error = signal<string | null>(null);
  const list = signal(vehicles);
  return {
    search: signal(''),
    pageIndex: signal(0),
    pageSize: signal(10),
    vehicles: list,
    total: signal(vehicles.length),
    loading,
    error,
    isEmpty: computed(() => !loading() && !error() && list().length === 0),
    setSearch: vi.fn(),
    setPage: vi.fn(),
    reload: vi.fn(),
    createVehicle: vi.fn(),
    deleteVehicle: vi.fn(() => of(undefined)),
  };
}

/** Clicks a button in the open dialog (dialogs are drawn outside the component, in document.body). */
async function clickDialogButton(text: string): Promise<void> {
  await new Promise((resolve) => setTimeout(resolve));
  // A closed dialog can still be in the page while it animates away, so use the newest one
  const dialogs = document.querySelectorAll('mat-dialog-container');
  const newest = dialogs[dialogs.length - 1];
  const buttons = Array.from(newest.querySelectorAll<HTMLButtonElement>('mat-dialog-actions button'));
  buttons.find((button) => button.textContent?.includes(text))?.click();
  // The result arrives after the closing animation (a timer in the test browser), so wait a little
  await new Promise((resolve) => setTimeout(resolve, 300));
}

describe('Vehicles page', () => {
  let store: ReturnType<typeof fakeStore>;

  async function render() {
    const fixture = TestBed.createComponent(Vehicles);
    await fixture.whenStable();
    return fixture.nativeElement as HTMLElement;
  }

  beforeEach(() => {
    store = fakeStore();
    TestBed.configureTestingModule({
      imports: [Vehicles],
      providers: [provideRouter([]), { provide: VehiclesStore, useValue: store }],
    });
  });

  it('lists the vehicles with a link to each detail page', async () => {
    const element = await render();
    const links = Array.from(element.querySelectorAll('a.plate'));

    expect(links.map((link) => link.textContent?.trim())).toEqual(['ABC-123', 'GHI-789']);
    expect(links[1].getAttribute('href')).toBe('/vehicles/3');
    expect(element.textContent).toContain('2 vehicles registered');
  });

  it('marks vehicles built before 2020', async () => {
    const element = await render();
    const rows = element.querySelectorAll('tr.mat-mdc-row');
    expect(rows[0].textContent).not.toContain('Pre-2020');
    expect(rows[1].textContent).toContain('Pre-2020');
  });

  it('passes the typed search text to the store', async () => {
    const element = await render();
    const input = element.querySelector('input') as HTMLInputElement;
    input.value = 'bmw';
    input.dispatchEvent(new Event('input'));

    expect(store.setSearch).toHaveBeenCalledWith('bmw');
  });

  it('deletes a vehicle only after the user confirms', async () => {
    const element = await render();
    const deleteButton = element.querySelector('button[aria-label="Delete GHI-789"]') as HTMLButtonElement;

    deleteButton.click();
    await clickDialogButton('Cancel');
    expect(store.deleteVehicle).not.toHaveBeenCalled();

    deleteButton.click();
    await clickDialogButton('Delete');
    expect(store.deleteVehicle).toHaveBeenCalledWith(3);
  });

  it('shows the empty message for a search without results', async () => {
    store.vehicles.set([]);
    store.search.set('tesla');
    const element = await render();

    expect(element.textContent).toContain('No vehicles match "tesla".');
    expect(element.querySelector('table')).toBeNull();
  });
});
