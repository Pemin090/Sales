import { KpiMetrics } from '../types/sales';
import {
  formatCurrency,
  formatNumber,
  formatPercent,
  formatWholeCurrency,
} from '../utils/analyticsEngine';

interface KpiGridProps {
  kpis: KpiMetrics;
  recordCount: number;
}

export function KpiGrid({ kpis, recordCount }: KpiGridProps) {
  const items = [
    {
      label: 'Total Revenue',
      value: formatWholeCurrency(kpis.totalRevenue),
      subtext: `${formatNumber(recordCount)} line items`,
      highlight: true,
    },
    {
      label: 'Total Profit',
      value: formatWholeCurrency(kpis.totalProfit),
      subtext: 'Net operating earnings',
      highlight: false,
    },
    {
      label: 'Total Sales',
      value: formatNumber(kpis.totalSales),
      subtext: 'Units sold across orders',
      highlight: false,
    },
    {
      label: 'Total Orders',
      value: formatNumber(kpis.totalOrders),
      subtext: 'Distinct order IDs',
      highlight: false,
    },
    {
      label: 'Average Order Value',
      value: formatCurrency(kpis.aov),
      subtext: 'Revenue per order',
      highlight: false,
    },
    {
      label: 'Total Customers',
      value: formatNumber(kpis.totalCustomers),
      subtext: 'Unique active accounts',
      highlight: false,
    },
    {
      label: 'Profit Margin',
      value: formatPercent(kpis.profitMargin),
      subtext: 'Profit to revenue ratio',
      highlight: false,
    },
  ];

  return (
    <section aria-label="Key Performance Indicators" className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 xl:grid-cols-7 gap-4">
      {items.map((item) => (
        <div
          key={item.label}
          className={`rounded-lg border p-4 transition-colors duration-150 ${
            item.highlight
              ? 'bg-[#0B1F3B] border-[#0B1F3B] text-white'
              : 'bg-white border-slate-200 text-slate-900 hover:border-slate-300'
          }`}
        >
          <div
            className={`text-xs font-medium tracking-normal ${
              item.highlight ? 'text-blue-200' : 'text-slate-500'
            }`}
          >
            {item.label}
          </div>
          <div
            className={`mt-2 text-2xl font-bold font-mono tabular-nums tracking-tight ${
              item.highlight ? 'text-white' : 'text-[#0B1F3B]'
            }`}
          >
            {item.value}
          </div>
          <div
            className={`mt-1.5 text-xs ${
              item.highlight ? 'text-slate-300' : 'text-slate-400'
            }`}
          >
            {item.subtext}
          </div>
        </div>
      ))}
    </section>
  );
}
