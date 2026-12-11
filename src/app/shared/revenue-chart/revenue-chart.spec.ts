import { TestBed } from '@angular/core/testing';
import { provideCharts, withDefaultRegisterables } from 'ng2-charts';
import { lastMonths } from '../../features/revenue/revenue-months';
import { RevenueChart } from './revenue-chart';

// Note: the test browser (jsdom) cannot draw on a canvas, so these tests check what screen readers
// and the table get; the drawing itself is checked by looking at the app.
describe('RevenueChart', () => {
  const months = lastMonths(
    [
      { year: 2026, month: 9, totalRevenue: 150 },
      { year: 2026, month: 11, totalRevenue: 60 },
    ],
    new Date(2026, 11, 11),
    4,
  );

  async function render() {
    vi.spyOn(console, 'error').mockImplementation(() => {}); // "can't acquire context" from the canvas in jsdom
    TestBed.configureTestingModule({ providers: [provideCharts(withDefaultRegisterables())] });
    const fixture = TestBed.createComponent(RevenueChart);
    fixture.componentRef.setInput('months', months);
    await fixture.whenStable();
    return fixture.nativeElement as HTMLElement;
  }

  afterEach(() => vi.restoreAllMocks());

  it('describes the chart for screen readers', async () => {
    const element = await render();
    const label = element.querySelector('canvas')?.getAttribute('aria-label');
    expect(label).toBe('Revenue by month from Sep 2026 to Dec 2026. Highest: Sep 2026, €150.00.');
  });

  it('offers the same numbers as a table', async () => {
    const element = await render();
    const rows = Array.from(element.querySelectorAll('tbody tr')).map((row) =>
      Array.from(row.children).map((cell) => cell.textContent?.trim()),
    );
    expect(rows).toEqual([
      ['Sep 2026', '€150.00'],
      ['Oct 2026', '€0.00'],
      ['Nov 2026', '€60.00'],
      ['Dec 2026', '€0.00'],
    ]);
  });
});
