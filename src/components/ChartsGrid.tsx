import Chart, { ChartConfiguration } from 'chart.js/auto';
import { useMemo, useState } from 'react';
import {
  CategoryMetric,
  MonthlyMetric,
  ProductMetric,
  RegionalMetric,
} from '../types/sales';
import { formatCompactCurrency, formatWholeCurrency } from '../utils/analyticsEngine';
import { ChartCanvas } from './ChartCanvas';

interface ChartsGridProps {
  monthlyTrend: MonthlyMetric[];
  categories: CategoryMetric[];
  topProducts: ProductMetric[];
  regionalAnalysis: RegionalMetric[];
  onRegisterChart: (id: string, title: string, chart: Chart | null) => void;
}

const CHART_FONT_FAMILY = '"DM Sans", system-ui, -apple-system, sans-serif';
const PALETTE = ['#0B1F3B', '#1D4ED8', '#3B82F6', '#0EA5E9', '#64748B', '#14B8A6', '#475569'];

export function ChartsGrid({
  monthlyTrend,
  categories,
  topProducts,
  regionalAnalysis,
  onRegisterChart,
}: ChartsGridProps) {
  const [categoryMetricMode, setCategoryMetricMode] = useState<'revenue' | 'units'>('revenue');
  const [comparisonDimension, setComparisonDimension] = useState<'month' | 'category'>('month');
  const [growthMode, setGrowthMode] = useState<'mom' | 'units'>('mom');

  // 1. Monthly Revenue Trend - Line Chart
  const revenueTrendConfig = useMemo<ChartConfiguration>(
    () => ({
      type: 'line',
      data: {
        labels: monthlyTrend.map((m) => m.label),
        datasets: [
          {
            label: 'Monthly Revenue',
            data: monthlyTrend.map((m) => m.revenue),
            borderColor: '#1D4ED8',
            backgroundColor: 'rgba(29, 78, 216, 0.08)',
            borderWidth: 2.5,
            pointRadius: 3,
            pointHoverRadius: 5,
            pointBackgroundColor: '#0B1F3B',
            pointBorderColor: '#FFFFFF',
            pointBorderWidth: 1.5,
            tension: 0.25,
            fill: false,
          },
        ],
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        interaction: { mode: 'index', intersect: false },
        plugins: {
          legend: { display: false },
          tooltip: {
            backgroundColor: '#0B1F3B',
            titleFont: { family: CHART_FONT_FAMILY, weight: 'bold' },
            bodyFont: { family: CHART_FONT_FAMILY },
            callbacks: {
              label: (ctx) => `Revenue: ${formatWholeCurrency(Number(ctx.parsed.y ?? 0))}`,
            },
          },
        },
        scales: {
          x: {
            grid: { display: false },
            ticks: { color: '#64748B', font: { family: CHART_FONT_FAMILY, size: 11 }, maxRotation: 45 },
          },
          y: {
            beginAtZero: true,
            grid: { color: '#F1F5F9' },
            ticks: {
              color: '#64748B',
              font: { family: CHART_FONT_FAMILY, size: 11 },
              callback: (val) => formatCompactCurrency(Number(val)),
            },
          },
        },
      },
    }),
    [monthlyTrend]
  );

  // 2. Sales by Category - Pie Chart
  const categoryPieConfig = useMemo<ChartConfiguration>(
    () => ({
      type: 'pie',
      data: {
        labels: categories.map((c) => c.category),
        datasets: [
          {
            label: categoryMetricMode === 'revenue' ? 'Revenue' : 'Units Sold',
            data: categories.map((c) => (categoryMetricMode === 'revenue' ? c.revenue : c.units)),
            backgroundColor: categories.map((_, idx) => PALETTE[idx % PALETTE.length]),
            borderColor: '#FFFFFF',
            borderWidth: 2,
          },
        ],
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: {
            position: 'right',
            labels: {
              color: '#334155',
              font: { family: CHART_FONT_FAMILY, size: 11 },
              boxWidth: 12,
              padding: 12,
            },
          },
          tooltip: {
            backgroundColor: '#0B1F3B',
            callbacks: {
              label: (ctx) => {
                const cat = categories[ctx.dataIndex];
                if (!cat) return '';
                const val =
                  categoryMetricMode === 'revenue'
                    ? formatWholeCurrency(cat.revenue)
                    : `${cat.units.toLocaleString()} units`;
                return `${cat.category}: ${val} (${cat.sharePct.toFixed(1)}%)`;
              },
            },
          },
        },
      },
    }),
    [categories, categoryMetricMode]
  );

  // 3. Top 10 Performing Products - Horizontal Bar Chart
  const topProductsConfig = useMemo<ChartConfiguration>(
    () => ({
      type: 'bar',
      data: {
        labels: topProducts.map((p) => p.productName),
        datasets: [
          {
            label: 'Revenue',
            data: topProducts.map((p) => p.revenue),
            backgroundColor: '#0B1F3B',
            hoverBackgroundColor: '#1D4ED8',
            borderRadius: 4,
            barThickness: 18,
          },
        ],
      },
      options: {
        indexAxis: 'y',
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: { display: false },
          tooltip: {
            backgroundColor: '#0B1F3B',
            callbacks: {
              label: (ctx) => {
                const prod = topProducts[ctx.dataIndex];
                if (!prod) return '';
                return `Revenue: ${formatWholeCurrency(prod.revenue)} · ${prod.units.toLocaleString()} units`;
              },
            },
          },
        },
        scales: {
          x: {
            beginAtZero: true,
            grid: { color: '#F1F5F9' },
            ticks: {
              color: '#64748B',
              font: { family: CHART_FONT_FAMILY, size: 11 },
              callback: (val) => formatCompactCurrency(Number(val)),
            },
          },
          y: {
            grid: { display: false },
            ticks: { color: '#334155', font: { family: CHART_FONT_FAMILY, size: 11 } },
          },
        },
      },
    }),
    [topProducts]
  );

  // 4. Regional Sales Analysis - Bar Chart
  const regionalConfig = useMemo<ChartConfiguration>(
    () => ({
      type: 'bar',
      data: {
        labels: regionalAnalysis.map((r) => r.region),
        datasets: [
          {
            label: 'Revenue',
            data: regionalAnalysis.map((r) => r.revenue),
            backgroundColor: '#1D4ED8',
            borderRadius: 4,
          },
          {
            label: 'Profit',
            data: regionalAnalysis.map((r) => r.profit),
            backgroundColor: '#0B1F3B',
            borderRadius: 4,
          },
        ],
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        interaction: { mode: 'index', intersect: false },
        plugins: {
          legend: {
            position: 'top',
            align: 'end',
            labels: {
              color: '#334155',
              font: { family: CHART_FONT_FAMILY, size: 11 },
              boxWidth: 12,
            },
          },
          tooltip: {
            backgroundColor: '#0B1F3B',
            callbacks: {
              label: (ctx) => `${ctx.dataset.label}: ${formatWholeCurrency(Number(ctx.parsed.y ?? 0))}`,
            },
          },
        },
        scales: {
          x: {
            grid: { display: false },
            ticks: { color: '#334155', font: { family: CHART_FONT_FAMILY, size: 11 } },
          },
          y: {
            beginAtZero: true,
            grid: { color: '#F1F5F9' },
            ticks: {
              color: '#64748B',
              font: { family: CHART_FONT_FAMILY, size: 11 },
              callback: (val) => formatCompactCurrency(Number(val)),
            },
          },
        },
      },
    }),
    [regionalAnalysis]
  );

  // 5. Profit vs Revenue - Comparison Chart
  const profitVsRevenueConfig = useMemo<ChartConfiguration>(() => {
    const labels =
      comparisonDimension === 'month'
        ? monthlyTrend.map((m) => m.label)
        : categories.map((c) => c.category);
    const revenueData =
      comparisonDimension === 'month'
        ? monthlyTrend.map((m) => m.revenue)
        : categories.map((c) => c.revenue);
    const profitData =
      comparisonDimension === 'month'
        ? monthlyTrend.map((m) => m.profit)
        : categories.map((c) => c.profit);

    return {
      type: 'bar',
      data: {
        labels,
        datasets: [
          {
            label: 'Revenue',
            data: revenueData,
            backgroundColor: '#3B82F6',
            borderRadius: 4,
          },
          {
            label: 'Profit',
            data: profitData,
            backgroundColor: '#0F766E',
            borderRadius: 4,
          },
        ],
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        interaction: { mode: 'index', intersect: false },
        plugins: {
          legend: {
            position: 'top',
            align: 'end',
            labels: {
              color: '#334155',
              font: { family: CHART_FONT_FAMILY, size: 11 },
              boxWidth: 12,
            },
          },
          tooltip: {
            backgroundColor: '#0B1F3B',
            callbacks: {
              label: (ctx) => `${ctx.dataset.label}: ${formatWholeCurrency(Number(ctx.parsed.y ?? 0))}`,
            },
          },
        },
        scales: {
          x: {
            grid: { display: false },
            ticks: { color: '#64748B', font: { family: CHART_FONT_FAMILY, size: 11 }, maxRotation: 45 },
          },
          y: {
            beginAtZero: true,
            grid: { color: '#F1F5F9' },
            ticks: {
              color: '#64748B',
              font: { family: CHART_FONT_FAMILY, size: 11 },
              callback: (val) => formatCompactCurrency(Number(val)),
            },
          },
        },
      },
    };
  }, [comparisonDimension, monthlyTrend, categories]);

  // 6. Monthly Sales Growth - Area Chart
  const salesGrowthAreaConfig = useMemo<ChartConfiguration>(() => {
    const isMom = growthMode === 'mom';
    return {
      type: 'line',
      data: {
        labels: monthlyTrend.map((m) => m.label),
        datasets: [
          {
            label: isMom ? 'MoM Revenue Growth (%)' : 'Monthly Units Sold',
            data: monthlyTrend.map((m) => (isMom ? Number((m.momGrowthPct ?? 0).toFixed(2)) : m.units)),
            borderColor: '#0B1F3B',
            backgroundColor: 'rgba(11, 31, 59, 0.12)',
            borderWidth: 2,
            pointRadius: 3,
            pointBackgroundColor: '#1D4ED8',
            fill: true,
            tension: 0.3,
          },
        ],
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        interaction: { mode: 'index', intersect: false },
        plugins: {
          legend: { display: false },
          tooltip: {
            backgroundColor: '#0B1F3B',
            callbacks: {
              label: (ctx) => {
                const v = Number(ctx.parsed.y ?? 0);
                return isMom ? `MoM Growth: ${v >= 0 ? '+' : ''}${v.toFixed(1)}%` : `Units Sold: ${v.toLocaleString()}`;
              },
            },
          },
        },
        scales: {
          x: {
            grid: { display: false },
            ticks: { color: '#64748B', font: { family: CHART_FONT_FAMILY, size: 11 }, maxRotation: 45 },
          },
          y: {
            grid: { color: '#F1F5F9' },
            ticks: {
              color: '#64748B',
              font: { family: CHART_FONT_FAMILY, size: 11 },
              callback: (val) => (isMom ? `${val}%` : Number(val).toLocaleString()),
            },
          },
        },
      },
    };
  }, [monthlyTrend, growthMode]);

  return (
    <section aria-label="Interactive Data Visualizations" className="grid grid-cols-1 lg:grid-cols-2 gap-6">
      {/* 1. Monthly Revenue Trend */}
      <div className="bg-white border border-slate-200 rounded-lg p-5">
        <div className="flex items-start justify-between gap-4 mb-4">
          <div>
            <h3 className="text-base font-semibold text-[#0B1F3B]">Monthly Revenue Trend</h3>
            <p className="text-xs text-slate-500 mt-0.5">Chronological revenue trajectory across active period</p>
          </div>
        </div>
        <ChartCanvas
          id="chart-monthly-revenue"
          title="Monthly Revenue Trend"
          config={revenueTrendConfig}
          onRegisterChart={onRegisterChart}
        />
      </div>

      {/* 2. Sales by Category */}
      <div className="bg-white border border-slate-200 rounded-lg p-5">
        <div className="flex items-start justify-between gap-4 mb-4">
          <div>
            <h3 className="text-base font-semibold text-[#0B1F3B]">Sales by Category</h3>
            <p className="text-xs text-slate-500 mt-0.5">Proportional share across product lines</p>
          </div>
          <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-md shrink-0">
            <button
              type="button"
              onClick={() => setCategoryMetricMode('revenue')}
              className={`px-2.5 py-1 text-xs font-medium rounded transition-colors cursor-pointer whitespace-nowrap ${
                categoryMetricMode === 'revenue'
                  ? 'bg-white text-[#0B1F3B] shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Revenue
            </button>
            <button
              type="button"
              onClick={() => setCategoryMetricMode('units')}
              className={`px-2.5 py-1 text-xs font-medium rounded transition-colors cursor-pointer whitespace-nowrap ${
                categoryMetricMode === 'units'
                  ? 'bg-white text-[#0B1F3B] shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Units
            </button>
          </div>
        </div>
        <ChartCanvas
          id="chart-category-pie"
          title="Sales by Category"
          config={categoryPieConfig}
          onRegisterChart={onRegisterChart}
        />
      </div>

      {/* 3. Top 10 Performing Products */}
      <div className="bg-white border border-slate-200 rounded-lg p-5">
        <div className="flex items-start justify-between gap-4 mb-4">
          <div>
            <h3 className="text-base font-semibold text-[#0B1F3B]">Top 10 Performing Products</h3>
            <p className="text-xs text-slate-500 mt-0.5">Ranked by total filtered revenue</p>
          </div>
        </div>
        <ChartCanvas
          id="chart-top-products"
          title="Top 10 Performing Products"
          config={topProductsConfig}
          heightClass="h-80"
          onRegisterChart={onRegisterChart}
        />
      </div>

      {/* 4. Regional Sales Analysis */}
      <div className="bg-white border border-slate-200 rounded-lg p-5">
        <div className="flex items-start justify-between gap-4 mb-4">
          <div>
            <h3 className="text-base font-semibold text-[#0B1F3B]">Regional Sales Analysis</h3>
            <p className="text-xs text-slate-500 mt-0.5">Revenue and profit contribution by territory</p>
          </div>
        </div>
        <ChartCanvas
          id="chart-regional-sales"
          title="Regional Sales Analysis"
          config={regionalConfig}
          heightClass="h-80"
          onRegisterChart={onRegisterChart}
        />
      </div>

      {/* 5. Profit vs Revenue */}
      <div className="bg-white border border-slate-200 rounded-lg p-5">
        <div className="flex items-start justify-between gap-4 mb-4">
          <div>
            <h3 className="text-base font-semibold text-[#0B1F3B]">Profit vs Revenue</h3>
            <p className="text-xs text-slate-500 mt-0.5">Side-by-side earnings comparison</p>
          </div>
          <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-md shrink-0">
            <button
              type="button"
              onClick={() => setComparisonDimension('month')}
              className={`px-2.5 py-1 text-xs font-medium rounded transition-colors cursor-pointer whitespace-nowrap ${
                comparisonDimension === 'month'
                  ? 'bg-white text-[#0B1F3B] shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              By Month
            </button>
            <button
              type="button"
              onClick={() => setComparisonDimension('category')}
              className={`px-2.5 py-1 text-xs font-medium rounded transition-colors cursor-pointer whitespace-nowrap ${
                comparisonDimension === 'category'
                  ? 'bg-white text-[#0B1F3B] shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              By Category
            </button>
          </div>
        </div>
        <ChartCanvas
          id="chart-profit-vs-revenue"
          title="Profit vs Revenue"
          config={profitVsRevenueConfig}
          onRegisterChart={onRegisterChart}
        />
      </div>

      {/* 6. Monthly Sales Growth */}
      <div className="bg-white border border-slate-200 rounded-lg p-5">
        <div className="flex items-start justify-between gap-4 mb-4">
          <div>
            <h3 className="text-base font-semibold text-[#0B1F3B]">Monthly Sales Growth</h3>
            <p className="text-xs text-slate-500 mt-0.5">Month-over-month percentage velocity and unit volume</p>
          </div>
          <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-md shrink-0">
            <button
              type="button"
              onClick={() => setGrowthMode('mom')}
              className={`px-2.5 py-1 text-xs font-medium rounded transition-colors cursor-pointer whitespace-nowrap ${
                growthMode === 'mom'
                  ? 'bg-white text-[#0B1F3B] shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              MoM %
            </button>
            <button
              type="button"
              onClick={() => setGrowthMode('units')}
              className={`px-2.5 py-1 text-xs font-medium rounded transition-colors cursor-pointer whitespace-nowrap ${
                growthMode === 'units'
                  ? 'bg-white text-[#0B1F3B] shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Units Volume
            </button>
          </div>
        </div>
        <ChartCanvas
          id="chart-monthly-growth"
          title="Monthly Sales Growth"
          config={salesGrowthAreaConfig}
          onRegisterChart={onRegisterChart}
        />
      </div>
    </section>
  );
}
