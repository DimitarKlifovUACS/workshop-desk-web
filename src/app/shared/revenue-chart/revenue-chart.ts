import { Component, computed, inject, input } from '@angular/core';
import { ChartConfiguration, ScriptableContext } from 'chart.js';
import { BaseChartDirective, provideCharts, withDefaultRegisterables } from 'ng2-charts';
import { ThemeStore } from '../../core/theme/theme.store';
import { MonthPoint } from '../../features/revenue/revenue-months';
import { APP_CURRENCY, MoneyTotal } from '../money-total/money-total';

const money = new Intl.NumberFormat('en', { style: 'currency', currency: APP_CURRENCY });

/** Reads a colour token (e.g. --wd-accent) so the canvas uses the same colours as the CSS. */
function token(name: string): string {
  return getComputedStyle(document.documentElement).getPropertyValue(name).trim() || '#0075ff';
}

/** "#0075ff" + 0.4 -> "rgba(0, 117, 255, 0.4)" (the canvas needs real colour values, not CSS variables) */
function withAlpha(hex: string, alpha: number): string {
  const value = parseInt(hex.replace('#', ''), 16);
  return `rgba(${(value >> 16) & 255}, ${(value >> 8) & 255}, ${value & 255}, ${alpha})`;
}

/**
 * Revenue per month as an area chart (line with a gradient underneath), in the design's soft style.
 * A canvas is invisible to screen readers, so it gets a short summary as its label,
 * and the same numbers are available as a table ("Show as table").
 */
@Component({
  selector: 'app-revenue-chart',
  imports: [BaseChartDirective, MoneyTotal],
  // Chart.js is set up here, not in app.config.ts: then it is only downloaded with the pages that show a chart
  providers: [provideCharts(withDefaultRegisterables())],
  templateUrl: './revenue-chart.html',
  styleUrl: './revenue-chart.scss',
})
export class RevenueChart {
  readonly months = input.required<MonthPoint[]>();
  readonly height = input(300);

  private readonly theme = inject(ThemeStore).theme;

  /** Short description for screen readers, e.g. "Revenue from Jan 2026 to Dec 2026. Highest: Sep 2026, €150.00." */
  protected readonly summary = computed(() => {
    const months = this.months();
    if (months.length === 0) {
      return 'Revenue chart: no data.';
    }
    const best = months.reduce((top, month) => (month.revenue > top.revenue ? month : top));
    return `Revenue by month from ${months[0].label} to ${months.at(-1)?.label}. Highest: ${best.label}, ${money.format(best.revenue)}.`;
  });

  protected readonly data = computed<ChartConfiguration<'line'>['data']>(() => {
    this.theme(); // a canvas does not follow CSS variables: read the colours again when the theme changes
    const accent = token('--wd-accent');
    return {
      labels: this.months().map((month) => month.label.split(' ')[0]), // "Dec"
      datasets: [
        {
          label: 'Revenue',
          data: this.months().map((month) => month.revenue),
          borderColor: accent,
          borderWidth: 3,
          tension: 0.4, // soft curve
          cubicInterpolationMode: 'monotone', // never curve past the real values (no dip below €0)
          pointRadius: 0,
          pointHoverRadius: 5,
          pointBackgroundColor: accent,
          fill: true,
          // gradient from the accent colour at the top to transparent at the bottom
          backgroundColor: (context: ScriptableContext<'line'>) => {
            const { ctx, chartArea } = context.chart;
            if (!chartArea) {
              return 'transparent'; // the first time, before the chart knows its size
            }
            const gradient = ctx.createLinearGradient(0, chartArea.top, 0, chartArea.bottom);
            gradient.addColorStop(0, withAlpha(accent, 0.45));
            gradient.addColorStop(1, withAlpha(accent, 0));
            return gradient;
          },
        },
      ],
    };
  });

  protected readonly options = computed<ChartConfiguration<'line'>['options']>(() => {
    this.theme(); // same as above
    const text = token('--wd-text-secondary');
    const grid = token('--wd-card-edge');
    return {
      responsive: true,
      maintainAspectRatio: false,
      interaction: { mode: 'index', intersect: false },
      plugins: {
        legend: { display: false },
        tooltip: {
          callbacks: {
            title: (items) => this.months()[items[0].dataIndex]?.label ?? '',
            label: (item) => money.format(item.parsed.y ?? 0),
          },
        },
      },
      scales: {
        x: { grid: { display: false }, ticks: { color: text }, border: { display: false } },
        y: {
          beginAtZero: true,
          grid: { color: grid },
          border: { display: false },
          ticks: {
            color: text,
            callback: (value) => money.format(Number(value)).replace(/\.00$/, ''),
          },
        },
      },
    };
  });
}
