import { TestBed } from '@angular/core/testing';
import { of } from 'rxjs';
import { WorkshopApi } from '../../core/api/workshop-api';
import { RevenueMonth } from '../../core/models';
import { RevenueStore } from './revenue.store';

describe('RevenueStore', () => {
  function setup(rows: RevenueMonth[]) {
    TestBed.configureTestingModule({
      providers: [{ provide: WorkshopApi, useValue: { getRevenueByMonth: () => of(rows) } }],
    });
    const store = TestBed.inject(RevenueStore);
    store.load();
    return store;
  }

  const now = new Date();
  const thisYear = now.getFullYear();
  const thisMonth = now.getMonth() + 1;

  it('works out the total, this month and the best month', () => {
    const store = setup([
      { year: thisYear, month: thisMonth, totalRevenue: 60 },
      { year: thisYear - 5, month: 1, totalRevenue: 999 }, // older than 12 months: not counted
    ]);

    expect(store.months().length).toBe(12);
    expect(store.total()).toBe(60);
    expect(store.thisMonth()).toBe(60);
    expect(store.bestMonth().revenue).toBe(60);
  });

  it('is empty when there was no revenue in the last 12 months', () => {
    const store = setup([]);
    expect(store.isEmpty()).toBe(true);
    expect(store.total()).toBe(0);
  });
});
