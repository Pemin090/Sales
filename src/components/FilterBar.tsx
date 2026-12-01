import { RotateCcw, SlidersHorizontal } from 'lucide-react';
import { FilterState } from '../types/sales';

interface FilterBarProps {
  filters: FilterState;
  onChange: (next: FilterState) => void;
  onReset: () => void;
  options: {
    years: number[];
    categories: string[];
    products: string[];
    regions: string[];
    segments: string[];
    minDate: string;
    maxDate: string;
  };
  filteredCount: number;
  totalCount: number;
}

const MONTHS = [
  { value: '1', label: 'January' },
  { value: '2', label: 'February' },
  { value: '3', label: 'March' },
  { value: '4', label: 'April' },
  { value: '5', label: 'May' },
  { value: '6', label: 'June' },
  { value: '7', label: 'July' },
  { value: '8', label: 'August' },
  { value: '9', label: 'September' },
  { value: '10', label: 'October' },
  { value: '11', label: 'November' },
  { value: '12', label: 'December' },
];

export function FilterBar({
  filters,
  onChange,
  onReset,
  options,
  filteredCount,
  totalCount,
}: FilterBarProps) {
  const update = (key: keyof FilterState, value: string) => {
    onChange({ ...filters, [key]: value });
  };

  const activeCount = [
    filters.startDate !== '',
    filters.endDate !== '',
    filters.year !== 'all',
    filters.month !== 'all',
    filters.category !== 'all',
    filters.productName !== 'all',
    filters.region !== 'all',
    filters.customerSegment !== 'all',
  ].filter(Boolean).length;

  return (
    <section
      aria-label="Interactive Data Filters"
      className="bg-white border border-slate-200 rounded-lg p-4"
    >
      <div className="flex flex-wrap items-center justify-between gap-3 pb-3 mb-3 border-b border-slate-100">
        <div className="flex items-center gap-2.5 text-sm font-semibold text-[#0B1F3B]">
          <SlidersHorizontal className="w-4 h-4 text-blue-700" />
          <span>Data Slicers & Filters</span>
          <span className="text-xs font-normal text-slate-500 tabular-nums">
            · Showing {filteredCount.toLocaleString()} of {totalCount.toLocaleString()} records
          </span>
          {activeCount > 0 && (
            <span className="text-xs font-medium text-blue-700 tabular-nums">
              · {activeCount} active
            </span>
          )}
        </div>
        <button
          type="button"
          onClick={onReset}
          disabled={activeCount === 0}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md border border-slate-200 text-slate-700 hover:bg-slate-50 hover:text-[#0B1F3B] disabled:opacity-40 disabled:cursor-not-allowed transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          Reset Filters
        </button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 xl:grid-cols-8 gap-3">
        <div>
          <label htmlFor="filter-start-date" className="block text-xs font-medium text-slate-600 mb-1">
            Start Date
          </label>
          <input
            id="filter-start-date"
            type="date"
            value={filters.startDate}
            min={options.minDate}
            max={options.maxDate}
            onChange={(e) => update('startDate', e.target.value)}
            className="w-full h-9 px-2.5 text-xs bg-white border border-slate-200 rounded-md text-slate-800 focus:outline-none focus:border-blue-700 focus:ring-1 focus:ring-blue-700 tabular-nums"
          />
        </div>

        <div>
          <label htmlFor="filter-end-date" className="block text-xs font-medium text-slate-600 mb-1">
            End Date
          </label>
          <input
            id="filter-end-date"
            type="date"
            value={filters.endDate}
            min={options.minDate}
            max={options.maxDate}
            onChange={(e) => update('endDate', e.target.value)}
            className="w-full h-9 px-2.5 text-xs bg-white border border-slate-200 rounded-md text-slate-800 focus:outline-none focus:border-blue-700 focus:ring-1 focus:ring-blue-700 tabular-nums"
          />
        </div>

        <div>
          <label htmlFor="filter-year" className="block text-xs font-medium text-slate-600 mb-1">
            Year
          </label>
          <select
            id="filter-year"
            value={filters.year}
            onChange={(e) => update('year', e.target.value)}
            className="w-full h-9 px-2.5 text-xs bg-white border border-slate-200 rounded-md text-slate-800 focus:outline-none focus:border-blue-700 focus:ring-1 focus:ring-blue-700"
          >
            <option value="all">All Years</option>
            {options.years.map((yr) => (
              <option key={yr} value={String(yr)}>
                {yr}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label htmlFor="filter-month" className="block text-xs font-medium text-slate-600 mb-1">
            Month
          </label>
          <select
            id="filter-month"
            value={filters.month}
            onChange={(e) => update('month', e.target.value)}
            className="w-full h-9 px-2.5 text-xs bg-white border border-slate-200 rounded-md text-slate-800 focus:outline-none focus:border-blue-700 focus:ring-1 focus:ring-blue-700"
          >
            <option value="all">All Months</option>
            {MONTHS.map((m) => (
              <option key={m.value} value={m.value}>
                {m.label}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label htmlFor="filter-category" className="block text-xs font-medium text-slate-600 mb-1">
            Product Category
          </label>
          <select
            id="filter-category"
            value={filters.category}
            onChange={(e) => update('category', e.target.value)}
            className="w-full h-9 px-2.5 text-xs bg-white border border-slate-200 rounded-md text-slate-800 focus:outline-none focus:border-blue-700 focus:ring-1 focus:ring-blue-700"
          >
            <option value="all">All Categories</option>
            {options.categories.map((cat) => (
              <option key={cat} value={cat}>
                {cat}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label htmlFor="filter-product" className="block text-xs font-medium text-slate-600 mb-1">
            Product Name
          </label>
          <select
            id="filter-product"
            value={filters.productName}
            onChange={(e) => update('productName', e.target.value)}
            className="w-full h-9 px-2.5 text-xs bg-white border border-slate-200 rounded-md text-slate-800 focus:outline-none focus:border-blue-700 focus:ring-1 focus:ring-blue-700"
          >
            <option value="all">All Products</option>
            {options.products.map((p) => (
              <option key={p} value={p}>
                {p}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label htmlFor="filter-region" className="block text-xs font-medium text-slate-600 mb-1">
            Region
          </label>
          <select
            id="filter-region"
            value={filters.region}
            onChange={(e) => update('region', e.target.value)}
            className="w-full h-9 px-2.5 text-xs bg-white border border-slate-200 rounded-md text-slate-800 focus:outline-none focus:border-blue-700 focus:ring-1 focus:ring-blue-700"
          >
            <option value="all">All Regions</option>
            {options.regions.map((r) => (
              <option key={r} value={r}>
                {r}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label htmlFor="filter-segment" className="block text-xs font-medium text-slate-600 mb-1">
            Customer Segment
          </label>
          <select
            id="filter-segment"
            value={filters.customerSegment}
            onChange={(e) => update('customerSegment', e.target.value)}
            className="w-full h-9 px-2.5 text-xs bg-white border border-slate-200 rounded-md text-slate-800 focus:outline-none focus:border-blue-700 focus:ring-1 focus:ring-blue-700"
          >
            <option value="all">All Segments</option>
            {options.segments.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>
        </div>
      </div>
    </section>
  );
}
