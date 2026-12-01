import {
  CategoryMetric,
  CustomerMetric,
  FilterState,
  KpiMetrics,
  MonthlyMetric,
  ProductMetric,
  RegionalMetric,
  SalesRecord,
} from '../types/sales';

const MONTH_NAMES = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

export function formatMonthLabel(monthKey: string): string {
  const [yr, mo] = monthKey.split('-');
  const mIdx = Number(mo) - 1;
  if (!yr || Number.isNaN(mIdx) || mIdx < 0 || mIdx > 11) return monthKey;
  return `${MONTH_NAMES[mIdx]} ${yr}`;
}

export function formatCurrency(value: number): string {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(value);
}

export function formatWholeCurrency(value: number): string {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(value);
}

export function formatCompactCurrency(value: number): string {
  if (Math.abs(value) >= 1_000_000) {
    return `$${(value / 1_000_000).toFixed(2)}M`;
  }
  if (Math.abs(value) >= 1_000) {
    return `$${(value / 1_000).toFixed(1)}K`;
  }
  return formatWholeCurrency(value);
}

export function formatNumber(value: number): string {
  return new Intl.NumberFormat('en-US', {
    maximumFractionDigits: 0,
  }).format(value);
}

export function formatPercent(value: number, decimals = 1): string {
  return `${value.toFixed(decimals)}%`;
}

export function applyFilters(records: SalesRecord[], filters: FilterState): SalesRecord[] {
  return records.filter((row) => {
    if (filters.startDate && row.orderDate < filters.startDate) return false;
    if (filters.endDate && row.orderDate > filters.endDate) return false;
    if (filters.year !== 'all' && String(row.year) !== filters.year) return false;
    if (filters.month !== 'all' && String(row.month) !== filters.month) return false;
    if (filters.category !== 'all' && row.category !== filters.category) return false;
    if (filters.productName !== 'all' && row.productName !== filters.productName) return false;
    if (filters.region !== 'all' && row.region !== filters.region) return false;
    if (filters.customerSegment !== 'all' && row.customerSegment !== filters.customerSegment) return false;
    return true;
  });
}

export function extractFilterOptions(records: SalesRecord[]) {
  const years = Array.from(new Set(records.map((r) => r.year))).sort((a, b) => b - a);
  const categories = Array.from(new Set(records.map((r) => r.category))).sort();
  const products = Array.from(new Set(records.map((r) => r.productName))).sort();
  const regions = Array.from(new Set(records.map((r) => r.region))).sort();
  const segments = Array.from(new Set(records.map((r) => r.customerSegment))).sort();

  const dates = records.map((r) => r.orderDate).filter(Boolean).sort();
  const minDate = dates[0] || '';
  const maxDate = dates[dates.length - 1] || '';

  return { years, categories, products, regions, segments, minDate, maxDate };
}

export function calculateKpis(records: SalesRecord[]): KpiMetrics {
  if (records.length === 0) {
    return {
      totalSales: 0,
      totalRevenue: 0,
      totalOrders: 0,
      totalProfit: 0,
      aov: 0,
      totalCustomers: 0,
      profitMargin: 0,
    };
  }

  let totalSales = 0;
  let totalRevenue = 0;
  let totalProfit = 0;
  const orderIds = new Set<string>();
  const customers = new Set<string>();

  for (const r of records) {
    totalSales += r.quantity;
    totalRevenue += r.revenue;
    totalProfit += r.profit;
    if (r.orderId) orderIds.add(r.orderId);
    if (r.customerName) customers.add(r.customerName);
  }

  const totalOrders = orderIds.size || records.length;
  const totalCustomers = customers.size;
  const aov = totalOrders > 0 ? totalRevenue / totalOrders : 0;
  const profitMargin = totalRevenue > 0 ? (totalProfit / totalRevenue) * 100 : 0;

  return {
    totalSales,
    totalRevenue,
    totalOrders,
    totalProfit,
    aov,
    totalCustomers,
    profitMargin,
  };
}

export function getMonthlyTrend(records: SalesRecord[]): MonthlyMetric[] {
  const map = new Map<
    string,
    { revenue: number; profit: number; units: number; orderIds: Set<string> }
  >();

  for (const r of records) {
    if (!r.monthKey) continue;
    let entry = map.get(r.monthKey);
    if (!entry) {
      entry = { revenue: 0, profit: 0, units: 0, orderIds: new Set() };
      map.set(r.monthKey, entry);
    }
    entry.revenue += r.revenue;
    entry.profit += r.profit;
    entry.units += r.quantity;
    if (r.orderId) entry.orderIds.add(r.orderId);
  }

  const sortedKeys = Array.from(map.keys()).sort((a, b) => a.localeCompare(b));
  const result: MonthlyMetric[] = [];

  for (let i = 0; i < sortedKeys.length; i++) {
    const key = sortedKeys[i];
    const entry = map.get(key)!;
    const prev = i > 0 ? result[i - 1] : null;
    const momGrowthPct =
      prev && prev.revenue > 0 ? ((entry.revenue - prev.revenue) / prev.revenue) * 100 : null;

    result.push({
      monthKey: key,
      label: formatMonthLabel(key),
      revenue: entry.revenue,
      profit: entry.profit,
      units: entry.units,
      orders: entry.orderIds.size,
      momGrowthPct,
    });
  }

  return result;
}

export function getCategoryBreakdown(records: SalesRecord[]): CategoryMetric[] {
  const map = new Map<
    string,
    { revenue: number; profit: number; units: number; orderIds: Set<string> }
  >();
  let totalRev = 0;

  for (const r of records) {
    totalRev += r.revenue;
    const cat = r.category || 'Uncategorized';
    let entry = map.get(cat);
    if (!entry) {
      entry = { revenue: 0, profit: 0, units: 0, orderIds: new Set() };
      map.set(cat, entry);
    }
    entry.revenue += r.revenue;
    entry.profit += r.profit;
    entry.units += r.quantity;
    if (r.orderId) entry.orderIds.add(r.orderId);
  }

  return Array.from(map.entries())
    .map(([category, entry]) => ({
      category,
      revenue: entry.revenue,
      profit: entry.profit,
      units: entry.units,
      orders: entry.orderIds.size,
      sharePct: totalRev > 0 ? (entry.revenue / totalRev) * 100 : 0,
    }))
    .sort((a, b) => b.revenue - a.revenue);
}

function aggregateProducts(records: SalesRecord[]): ProductMetric[] {
  const map = new Map<
    string,
    { category: string; revenue: number; profit: number; units: number; orderIds: Set<string> }
  >();

  for (const r of records) {
    const name = r.productName || 'Unnamed Product';
    let entry = map.get(name);
    if (!entry) {
      entry = {
        category: r.category,
        revenue: 0,
        profit: 0,
        units: 0,
        orderIds: new Set(),
      };
      map.set(name, entry);
    }
    entry.revenue += r.revenue;
    entry.profit += r.profit;
    entry.units += r.quantity;
    if (r.orderId) entry.orderIds.add(r.orderId);
  }

  return Array.from(map.entries()).map(([productName, entry]) => ({
    productName,
    category: entry.category,
    revenue: entry.revenue,
    profit: entry.profit,
    units: entry.units,
    orders: entry.orderIds.size,
    marginPct: entry.revenue > 0 ? (entry.profit / entry.revenue) * 100 : 0,
  }));
}

export function getTopProductsByRevenue(records: SalesRecord[], limit = 10): ProductMetric[] {
  return aggregateProducts(records)
    .sort((a, b) => b.revenue - a.revenue)
    .slice(0, limit);
}

export function getTopProductsByUnits(records: SalesRecord[], limit = 10): ProductMetric[] {
  return aggregateProducts(records)
    .sort((a, b) => b.units - a.units)
    .slice(0, limit);
}

export function getRegionalAnalysis(records: SalesRecord[]): RegionalMetric[] {
  const map = new Map<
    string,
    { revenue: number; profit: number; units: number; orderIds: Set<string> }
  >();
  let totalRev = 0;

  for (const r of records) {
    totalRev += r.revenue;
    const region = r.region || 'Unassigned';
    let entry = map.get(region);
    if (!entry) {
      entry = { revenue: 0, profit: 0, units: 0, orderIds: new Set() };
      map.set(region, entry);
    }
    entry.revenue += r.revenue;
    entry.profit += r.profit;
    entry.units += r.quantity;
    if (r.orderId) entry.orderIds.add(r.orderId);
  }

  return Array.from(map.entries())
    .map(([region, entry]) => ({
      region,
      revenue: entry.revenue,
      profit: entry.profit,
      units: entry.units,
      orders: entry.orderIds.size,
      sharePct: totalRev > 0 ? (entry.revenue / totalRev) * 100 : 0,
      marginPct: entry.revenue > 0 ? (entry.profit / entry.revenue) * 100 : 0,
    }))
    .sort((a, b) => b.revenue - a.revenue);
}

export function getMostValuableCustomers(records: SalesRecord[], limit = 10): CustomerMetric[] {
  const map = new Map<
    string,
    {
      customerSegment: string;
      region: string;
      revenue: number;
      profit: number;
      units: number;
      orderIds: Set<string>;
    }
  >();

  for (const r of records) {
    const name = r.customerName || 'Walk-in Customer';
    let entry = map.get(name);
    if (!entry) {
      entry = {
        customerSegment: r.customerSegment,
        region: r.region,
        revenue: 0,
        profit: 0,
        units: 0,
        orderIds: new Set(),
      };
      map.set(name, entry);
    }
    entry.revenue += r.revenue;
    entry.profit += r.profit;
    entry.units += r.quantity;
    if (r.orderId) entry.orderIds.add(r.orderId);
  }

  return Array.from(map.entries())
    .map(([customerName, entry]) => ({
      customerName,
      customerSegment: entry.customerSegment,
      region: entry.region,
      revenue: entry.revenue,
      profit: entry.profit,
      units: entry.units,
      orders: entry.orderIds.size,
    }))
    .sort((a, b) => b.revenue - a.revenue)
    .slice(0, limit);
}

export function getBestPerformingMonth(monthlyTrend: MonthlyMetric[]): MonthlyMetric | null {
  if (monthlyTrend.length === 0) return null;
  return [...monthlyTrend].sort((a, b) => b.revenue - a.revenue)[0];
}

export function getHighestRevenueRegion(regionalAnalysis: RegionalMetric[]): RegionalMetric | null {
  if (regionalAnalysis.length === 0) return null;
  return regionalAnalysis[0];
}

export interface DynamicInsight {
  title: string;
  detail: string;
}

export function generateDynamicInsights(
  records: SalesRecord[],
  kpis: KpiMetrics,
  monthlyTrend: MonthlyMetric[],
  regionalAnalysis: RegionalMetric[],
  topRevenueProducts: ProductMetric[],
  categories: CategoryMetric[]
): DynamicInsight[] {
  if (records.length === 0) return [];

  const insights: DynamicInsight[] = [];

  if (regionalAnalysis.length > 0) {
    const topReg = regionalAnalysis[0];
    insights.push({
      title: 'Regional Revenue Concentration',
      detail: `${topReg.region} leads all territories with ${formatCompactCurrency(topReg.revenue)} (${formatPercent(topReg.sharePct)} of total revenue) at a ${formatPercent(topReg.marginPct)} profit margin.`,
    });
  }

  if (topRevenueProducts.length > 0 && kpis.totalRevenue > 0) {
    const top3Rev = topRevenueProducts.slice(0, 3).reduce((sum, p) => sum + p.revenue, 0);
    const share = (top3Rev / kpis.totalRevenue) * 100;
    insights.push({
      title: 'Product Pareto Contribution',
      detail: `Top 3 products (${topRevenueProducts
        .slice(0, 3)
        .map((p) => p.productName)
        .join(', ')}) account for ${formatPercent(share)} of filtered revenue.`,
    });
  }

  if (monthlyTrend.length >= 2) {
    const latest = monthlyTrend[monthlyTrend.length - 1];
    const best = getBestPerformingMonth(monthlyTrend);
    const growthText =
      latest.momGrowthPct !== null
        ? `${latest.momGrowthPct >= 0 ? '+' : ''}${latest.momGrowthPct.toFixed(1)}% month-over-month`
        : 'steady volume';
    insights.push({
      title: 'Recent Momentum & Peak Period',
      detail: `Most recent period (${latest.label}) recorded ${formatCompactCurrency(latest.revenue)} (${growthText}). Peak revenue occurred in ${best?.label ?? latest.label} at ${formatCompactCurrency(best?.revenue ?? latest.revenue)}.`,
    });
  }

  if (categories.length > 0) {
    const highestMarginCat = [...categories].sort((a, b) => {
      const mA = a.revenue > 0 ? a.profit / a.revenue : 0;
      const mB = b.revenue > 0 ? b.profit / b.revenue : 0;
      return mB - mA;
    })[0];
    const marginVal = highestMarginCat.revenue > 0 ? (highestMarginCat.profit / highestMarginCat.revenue) * 100 : 0;
    insights.push({
      title: 'Category Profitability Leader',
      detail: `${highestMarginCat.category} achieves the strongest operating margin at ${formatPercent(marginVal)} across ${formatNumber(highestMarginCat.orders)} orders.`,
    });
  }

  return insights;
}
