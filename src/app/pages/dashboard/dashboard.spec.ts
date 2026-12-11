import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { OidcSecurityService } from 'angular-auth-oidc-client';
import { provideCharts, withDefaultRegisterables } from 'ng2-charts';
import { of } from 'rxjs';
import { WorkshopApi } from '../../core/api/workshop-api';
import { Dashboard } from './dashboard';

describe('Dashboard page', () => {
  afterEach(() => vi.restoreAllMocks());

  it('greets the user and shows the four figures with links', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {}); // the chart cannot draw in the test browser
    TestBed.configureTestingModule({
      imports: [Dashboard],
      providers: [
        provideRouter([]),
        provideCharts(withDefaultRegisterables()),
        {
          provide: OidcSecurityService,
          useValue: { userData$: of({ userData: { given_name: 'Dimitar' } }) },
        },
        {
          provide: WorkshopApi,
          useValue: {
            getVehicles: () =>
              of({ content: [], page: 0, size: 1, totalElements: 4, totalPages: 4 }),
            getOrders: () =>
              of([
                {
                  id: 6,
                  status: 'OPEN',
                  createdAt: '2026-12-11T10:53:38',
                  completedAt: null,
                  vehicleId: 7,
                  licensePlate: '888-ABC',
                },
              ]),
            getBoardWorkItems: () => of([]),
            getRevenueByMonth: () => of([]),
          },
        },
      ],
    });
    const fixture = TestBed.createComponent(Dashboard);
    await fixture.whenStable();
    const element = fixture.nativeElement as HTMLElement;

    expect(element.querySelector('.welcome-name')?.textContent).toContain('Dimitar');

    const tiles = Array.from(element.querySelectorAll('a.tile'));
    expect(tiles.map((tile) => tile.querySelector('.tile-label')?.textContent)).toEqual([
      'Vehicles',
      'Open orders',
      'Work in progress',
      'Revenue this month',
    ]);
    expect(tiles[0].querySelector('.tile-value')?.textContent?.trim()).toBe('4');
    expect(tiles[0].getAttribute('href')).toBe('/vehicles');

    expect(element.querySelector('a.order')?.getAttribute('href')).toBe('/orders/6');
  });
});
