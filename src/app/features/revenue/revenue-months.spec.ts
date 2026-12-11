import { lastMonths } from './revenue-months';

describe('lastMonths', () => {
  const rows = [
    { year: 2026, month: 9, totalRevenue: 150 },
    { year: 2026, month: 11, totalRevenue: 60 },
  ];

  it('returns every month up to the end date, oldest first', () => {
    const points = lastMonths(rows, new Date(2026, 11, 11), 4); // 11 Dec 2026
    expect(points.map((p) => p.label)).toEqual(['Sep 2026', 'Oct 2026', 'Nov 2026', 'Dec 2026']);
  });

  it('fills months without revenue with 0', () => {
    const points = lastMonths(rows, new Date(2026, 11, 11), 4);
    expect(points.map((p) => p.revenue)).toEqual([150, 0, 60, 0]);
  });

  it('crosses into the previous year correctly', () => {
    const points = lastMonths([], new Date(2027, 0, 5), 3); // 5 Jan 2027
    expect(points.map((p) => `${p.year}-${p.month}`)).toEqual(['2026-11', '2026-12', '2027-1']);
  });
});
