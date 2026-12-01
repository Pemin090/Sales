export interface SalesRecord {
  orderId: string;
  orderDate: string; // YYYY-MM-DD
  year: number;
  month: number; // 1 - 12
  monthKey: string; // YYYY-MM
  productName: string;
  category: string;
  quantity: number;
  unitPrice: number;
  revenue: number;
  profit: number;
  region: string;
  customerName: string;
  customerSegment: string;
}

export interface FilterState {
  startDate: string;
  endDate: string;
  year: string;
  month: string;
  category: string;
  productName: string;
  region: string;
  customerSegment: string;
}

export interface KpiMetrics {
  totalSales: number; // Total units sold
  totalRevenue: number;
  totalOrders: number;
  totalProfit: number;
  aov: number;
  totalCustomers: number;
  profitMargin: number; // Percentage 0-100
}

export type CanonicalField =
  | 'orderId'
  | 'orderDate'
  | 'productName'
  | 'category'
  | 'quantity'
  | 'unitPrice'
  | 'revenue'
  | 'profit'
  | 'cost'
  | 'region'
  | 'customerName'
  | 'customerSegment';

export type ColumnMapping = Partial<Record<CanonicalField, string>>;

export interface DatabaseConnectionConfig {
  id: string;
  name: string;
  engine: 'PostgreSQL / PostgREST' | 'REST JSON API' | 'Custom SQL Gateway';
  endpointUrl: string;
  authHeaderName: string;
  authHeaderValue: string;
  dataPath: string;
  lastSyncedAt?: string;
}

export interface DataSourceMeta {
  name: string;
  type: 'sample' | 'excel' | 'csv' | 'database';
  loadedAt: string;
  rowCount: number;
  skippedRows: number;
  warnings: string[];
  connectionId?: string;
}

export interface MonthlyMetric {
  monthKey: string;
  label: string;
  revenue: number;
  profit: number;
  units: number;
  orders: number;
  momGrowthPct: number | null;
}

export interface CategoryMetric {
  category: string;
  revenue: number;
  profit: number;
  units: number;
  orders: number;
  sharePct: number;
}

export interface ProductMetric {
  productName: string;
  category: string;
  revenue: number;
  profit: number;
  units: number;
  orders: number;
  marginPct: number;
}

export interface RegionalMetric {
  region: string;
  revenue: number;
  profit: number;
  units: number;
  orders: number;
  sharePct: number;
  marginPct: number;
}

export interface CustomerMetric {
  customerName: string;
  customerSegment: string;
  region: string;
  revenue: number;
  profit: number;
  units: number;
  orders: number;
}
