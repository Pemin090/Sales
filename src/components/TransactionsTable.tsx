import { ArrowDown, ArrowUp, ArrowUpDown, ChevronLeft, ChevronRight, Download, Search } from 'lucide-react';
import { useMemo, useState } from 'react';
import { SalesRecord } from '../types/sales';
import { formatCurrency, formatNumber } from '../utils/analyticsEngine';

interface TransactionsTableProps {
  records: SalesRecord[];
  onExportCsv: () => void;
  onExportExcel: () => void;
}

type SortField =
  | 'orderId'
  | 'orderDate'
  | 'productName'
  | 'category'
  | 'quantity'
  | 'unitPrice'
  | 'revenue'
  | 'profit'
  | 'region'
  | 'customerName';

type SortDirection = 'asc' | 'desc';

export function TransactionsTable({
  records,
  onExportCsv,
  onExportExcel,
}: TransactionsTableProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [sortField, setSortField] = useState<SortField>('orderDate');
  const [sortDir, setSortDir] = useState<SortDirection>('desc');
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(15);

  const handleSort = (field: SortField) => {
    if (sortField === field) {
      setSortDir((d) => (d === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortField(field);
      setSortDir(field === 'orderDate' || field === 'revenue' || field === 'profit' ? 'desc' : 'asc');
    }
    setPage(1);
  };

  const searchedAndSorted = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const filtered = q
      ? records.filter(
          (r) =>
            r.orderId.toLowerCase().includes(q) ||
            r.orderDate.toLowerCase().includes(q) ||
            r.productName.toLowerCase().includes(q) ||
            r.category.toLowerCase().includes(q) ||
            r.region.toLowerCase().includes(q) ||
            r.customerName.toLowerCase().includes(q)
        )
      : records;

    return [...filtered].sort((a, b) => {
      const valA = a[sortField];
      const valB = b[sortField];
      let cmp = 0;
      if (typeof valA === 'number' && typeof valB === 'number') {
        cmp = valA - valB;
      } else {
        cmp = String(valA).localeCompare(String(valB));
      }
      return sortDir === 'asc' ? cmp : -cmp;
    });
  }, [records, searchQuery, sortField, sortDir]);

  const totalPages = Math.max(1, Math.ceil(searchedAndSorted.length / pageSize));
  const safePage = Math.min(page, totalPages);
  const paginatedRows = useMemo(() => {
    const start = (safePage - 1) * pageSize;
    return searchedAndSorted.slice(start, start + pageSize);
  }, [searchedAndSorted, safePage, pageSize]);

  const columns: { key: SortField; label: string; align: 'left' | 'right' }[] = [
    { key: 'orderId', label: 'Order ID', align: 'left' },
    { key: 'orderDate', label: 'Order Date', align: 'left' },
    { key: 'productName', label: 'Product Name', align: 'left' },
    { key: 'category', label: 'Category', align: 'left' },
    { key: 'quantity', label: 'Quantity', align: 'right' },
    { key: 'unitPrice', label: 'Unit Price', align: 'right' },
    { key: 'revenue', label: 'Revenue', align: 'right' },
    { key: 'profit', label: 'Profit', align: 'right' },
    { key: 'region', label: 'Region', align: 'left' },
    { key: 'customerName', label: 'Customer Name', align: 'left' },
  ];

  return (
    <section
      aria-label="Sales Transactions Table"
      className="bg-white border border-slate-200 rounded-lg overflow-hidden"
    >
      <div className="px-5 py-4 border-b border-slate-200 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h3 className="text-base font-semibold text-[#0B1F3B]">Sales Transactions Ledger</h3>
          <p className="text-xs text-slate-500 mt-0.5 tabular-nums">
            {formatNumber(searchedAndSorted.length)} matching transaction(s)
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                setPage(1);
              }}
              placeholder="Search order, product, customer..."
              className="h-9 pl-9 pr-3 w-64 text-xs bg-white border border-slate-200 rounded-md text-slate-800 placeholder:text-slate-400 focus:outline-none focus:border-blue-700 focus:ring-1 focus:ring-blue-700"
            />
          </div>

          <button
            type="button"
            onClick={onExportCsv}
            className="inline-flex items-center gap-1.5 h-9 px-3 text-xs font-medium rounded-md border border-slate-200 text-slate-700 hover:bg-slate-50 hover:text-[#0B1F3B] transition-colors cursor-pointer whitespace-nowrap"
          >
            <Download className="w-3.5 h-3.5" />
            Export CSV
          </button>

          <button
            type="button"
            onClick={onExportExcel}
            className="inline-flex items-center gap-1.5 h-9 px-3 text-xs font-medium rounded-md bg-[#0B1F3B] text-white hover:bg-[#132F57] transition-colors cursor-pointer whitespace-nowrap"
          >
            <Download className="w-3.5 h-3.5" />
            Export Excel
          </button>
        </div>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="border-b border-slate-200 bg-slate-50">
              {columns.map((col) => {
                const isActive = sortField === col.key;
                return (
                  <th
                    key={col.key}
                    className={`py-2.5 px-3.5 text-xs font-semibold text-slate-600 select-none whitespace-nowrap ${
                      col.align === 'right' ? 'text-right' : 'text-left'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => handleSort(col.key)}
                      className={`inline-flex items-center gap-1 hover:text-[#0B1F3B] cursor-pointer ${
                        col.align === 'right' ? 'flex-row-reverse' : ''
                      }`}
                    >
                      <span>{col.label}</span>
                      {isActive ? (
                        sortDir === 'asc' ? (
                          <ArrowUp className="w-3.5 h-3.5 text-blue-700" />
                        ) : (
                          <ArrowDown className="w-3.5 h-3.5 text-blue-700" />
                        )
                      ) : (
                        <ArrowUpDown className="w-3 h-3 text-slate-400" />
                      )}
                    </button>
                  </th>
                );
              })}
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 text-xs">
            {paginatedRows.length === 0 ? (
              <tr>
                <td colSpan={10} className="py-12 text-center text-slate-500">
                  No transactions match your current search or filter criteria.
                </td>
              </tr>
            ) : (
              paginatedRows.map((row, i) => (
                <tr
                  key={`${row.orderId}-${row.productName}-${i}`}
                  className="hover:bg-slate-50/90 transition-colors"
                >
                  <td className="py-2.5 px-3.5 font-mono tabular-nums text-slate-700 whitespace-nowrap">
                    {row.orderId}
                  </td>
                  <td className="py-2.5 px-3.5 font-mono tabular-nums text-slate-600 whitespace-nowrap">
                    {row.orderDate}
                  </td>
                  <td className="py-2.5 px-3.5 font-medium text-slate-900 whitespace-nowrap">
                    {row.productName}
                  </td>
                  <td className="py-2.5 px-3.5 text-slate-600 whitespace-nowrap">
                    {row.category}
                  </td>
                  <td className="py-2.5 px-3.5 text-right font-mono tabular-nums text-slate-800 whitespace-nowrap">
                    {formatNumber(row.quantity)}
                  </td>
                  <td className="py-2.5 px-3.5 text-right font-mono tabular-nums text-slate-600 whitespace-nowrap">
                    {formatCurrency(row.unitPrice)}
                  </td>
                  <td className="py-2.5 px-3.5 text-right font-mono tabular-nums font-semibold text-[#0B1F3B] whitespace-nowrap">
                    {formatCurrency(row.revenue)}
                  </td>
                  <td
                    className={`py-2.5 px-3.5 text-right font-mono tabular-nums font-medium whitespace-nowrap ${
                      row.profit >= 0 ? 'text-emerald-700' : 'text-red-600'
                    }`}
                  >
                    {formatCurrency(row.profit)}
                  </td>
                  <td className="py-2.5 px-3.5 text-slate-600 whitespace-nowrap">
                    {row.region}
                  </td>
                  <td className="py-2.5 px-3.5 text-slate-800 whitespace-nowrap">
                    {row.customerName}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* Pagination Footer */}
      <div className="px-5 py-3 border-t border-slate-200 bg-slate-50/50 flex flex-wrap items-center justify-between gap-3 text-xs text-slate-600">
        <div className="flex items-center gap-2">
          <span>Rows per page:</span>
          <select
            aria-label="Rows per page"
            value={pageSize}
            onChange={(e) => {
              setPageSize(Number(e.target.value));
              setPage(1);
            }}
            className="h-7 px-2 bg-white border border-slate-200 rounded text-xs text-slate-800"
          >
            <option value={15}>15</option>
            <option value={25}>25</option>
            <option value={50}>50</option>
            <option value={100}>100</option>
          </select>
        </div>

        <div className="flex items-center gap-3">
          <span className="tabular-nums">
            Page {safePage} of {totalPages}
          </span>
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              disabled={safePage <= 1}
              aria-label="Previous page"
              className="p-1.5 rounded border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              disabled={safePage >= totalPages}
              aria-label="Next page"
              className="p-1.5 rounded border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}
