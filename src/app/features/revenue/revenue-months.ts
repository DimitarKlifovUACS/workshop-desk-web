import { RevenueMonth } from '../../core/models';

/** One month on the chart. */
export interface MonthPoint {
  year: number;
  month: number; // 1-12
  label: string; // e.g. "Dec 2026"
  revenue: number;
}

/**
 * The API only returns months that HAD revenue (a month with no completed orders is missing).
 * A chart needs every month, so this builds the last `count` months up to `end`, using 0 for missing ones.
 */
export function lastMonths(rows: RevenueMonth[], end: Date, count = 12): MonthPoint[] {
  const revenueByMonth = new Map(rows.map((row) => [`${row.year}-${row.month}`, row.totalRevenue]));
  const points: MonthPoint[] = [];

  for (let back = count - 1; back >= 0; back--) {
    const date = new Date(end.getFullYear(), end.getMonth() - back, 1); // JavaScript months start at 0
    const year = date.getFullYear();
    const month = date.getMonth() + 1;
    points.push({
      year,
      month,
      label: `${date.toLocaleString('en', { month: 'short' })} ${year}`,
      revenue: revenueByMonth.get(`${year}-${month}`) ?? 0,
    });
  }
  return points;
}
