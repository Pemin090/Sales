import {
  CustomerMetric,
  MonthlyMetric,
  ProductMetric,
  RegionalMetric,
} from '../types/sales';
import {
  DynamicInsight,
  formatNumber,
  formatPercent,
  formatWholeCurrency,
} from '../utils/analyticsEngine';

interface TopPerformanceSectionProps {
  topSellingProducts: ProductMetric[];
  topRevenueProducts: ProductMetric[];
  highestRevenueRegion: RegionalMetric | null;
  bestPerformingMonth: MonthlyMetric | null;
  mostValuableCustomers: CustomerMetric[];
  insights: DynamicInsight[];
}

export function TopPerformanceSection({
  topSellingProducts,
  topRevenueProducts,
  highestRevenueRegion,
  bestPerformingMonth,
  mostValuableCustomers,
  insights,
}: TopPerformanceSectionProps) {
  return (
    <div className="space-y-6">
      {/* Executive Spotlight Row: Highest Revenue Region & Best Performing Month + Dynamic Insights */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="bg-white border border-slate-200 rounded-lg p-5">
          <div className="text-xs font-medium text-slate-500">Highest Revenue Region</div>
          {highestRevenueRegion ? (
            <>
              <div className="mt-2 text-xl font-bold text-[#0B1F3B]">
                {highestRevenueRegion.region}
              </div>
              <div className="mt-3 grid grid-cols-3 gap-3 pt-3 border-t border-slate-100">
                <div>
                  <div className="text-xs text-slate-500">Revenue</div>
                  <div className="text-sm font-semibold font-mono tabular-nums text-slate-900 mt-0.5">
                    {formatWholeCurrency(highestRevenueRegion.revenue)}
                  </div>
                </div>
                <div>
                  <div className="text-xs text-slate-500">Share</div>
                  <div className="text-sm font-semibold font-mono tabular-nums text-blue-700 mt-0.5">
                    {formatPercent(highestRevenueRegion.sharePct)}
                  </div>
                </div>
                <div>
                  <div className="text-xs text-slate-500">Orders</div>
                  <div className="text-sm font-semibold font-mono tabular-nums text-slate-900 mt-0.5">
                    {formatNumber(highestRevenueRegion.orders)}
                  </div>
                </div>
              </div>
            </>
          ) : (
            <p className="mt-2 text-sm text-slate-500">No regional data for current filters.</p>
          )}
        </div>

        <div className="bg-white border border-slate-200 rounded-lg p-5">
          <div className="text-xs font-medium text-slate-500">Best Performing Month</div>
          {bestPerformingMonth ? (
            <>
              <div className="mt-2 text-xl font-bold text-[#0B1F3B]">
                {bestPerformingMonth.label}
              </div>
              <div className="mt-3 grid grid-cols-3 gap-3 pt-3 border-t border-slate-100">
                <div>
                  <div className="text-xs text-slate-500">Revenue</div>
                  <div className="text-sm font-semibold font-mono tabular-nums text-slate-900 mt-0.5">
                    {formatWholeCurrency(bestPerformingMonth.revenue)}
                  </div>
                </div>
                <div>
                  <div className="text-xs text-slate-500">Profit</div>
                  <div className="text-sm font-semibold font-mono tabular-nums text-emerald-700 mt-0.5">
                    {formatWholeCurrency(bestPerformingMonth.profit)}
                  </div>
                </div>
                <div>
                  <div className="text-xs text-slate-500">Units</div>
                  <div className="text-sm font-semibold font-mono tabular-nums text-slate-900 mt-0.5">
                    {formatNumber(bestPerformingMonth.units)}
                  </div>
                </div>
              </div>
            </>
          ) : (
            <p className="mt-2 text-sm text-slate-500">No monthly data for current filters.</p>
          )}
        </div>

        <div className="bg-[#0B1F3B] border border-[#0B1F3B] rounded-lg p-5 text-white">
          <div className="text-xs font-medium text-blue-200">Automated Data Summary</div>
          {insights.length > 0 ? (
            <div className="mt-2 space-y-2.5">
              {insights.slice(0, 2).map((ins) => (
                <div key={ins.title} className="text-xs leading-relaxed text-slate-200">
                  <span className="font-semibold text-white">{ins.title}: </span>
                  {ins.detail}
                </div>
              ))}
            </div>
          ) : (
            <p className="mt-2 text-xs text-slate-300">Adjust filters or import sales data to generate analytical summaries.</p>
          )}
        </div>
      </div>

      {/* Top 10 Best-Selling & Top 10 Revenue-Generating Products */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-100">
            <h3 className="text-base font-semibold text-[#0B1F3B]">Top 10 Best-Selling Products</h3>
            <p className="text-xs text-slate-500 mt-0.5">Ranked by total units sold</p>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
                  <th className="py-2.5 px-4 w-10 text-center">#</th>
                  <th className="py-2.5 px-4">Product Name</th>
                  <th className="py-2.5 px-4 text-right">Units Sold</th>
                  <th className="py-2.5 px-4 text-right">Orders</th>
                  <th className="py-2.5 px-4 text-right">Revenue</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs">
                {topSellingProducts.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="py-8 text-center text-slate-500">
                      No product records match current filters.
                    </td>
                  </tr>
                ) : (
                  topSellingProducts.map((p, idx) => (
                    <tr key={p.productName} className="hover:bg-slate-50/80 transition-colors">
                      <td className="py-2.5 px-4 text-center font-mono tabular-nums text-slate-400">
                        {idx + 1}
                      </td>
                      <td className="py-2.5 px-4">
                        <div className="font-medium text-slate-900">{p.productName}</div>
                        <div className="text-[11px] text-slate-500">{p.category}</div>
                      </td>
                      <td className="py-2.5 px-4 text-right font-mono tabular-nums font-semibold text-[#0B1F3B]">
                        {formatNumber(p.units)}
                      </td>
                      <td className="py-2.5 px-4 text-right font-mono tabular-nums text-slate-600">
                        {formatNumber(p.orders)}
                      </td>
                      <td className="py-2.5 px-4 text-right font-mono tabular-nums text-slate-900">
                        {formatWholeCurrency(p.revenue)}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-100">
            <h3 className="text-base font-semibold text-[#0B1F3B]">Top 10 Revenue-Generating Products</h3>
            <p className="text-xs text-slate-500 mt-0.5">Ranked by gross revenue and margin</p>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
                  <th className="py-2.5 px-4 w-10 text-center">#</th>
                  <th className="py-2.5 px-4">Product Name</th>
                  <th className="py-2.5 px-4 text-right">Revenue</th>
                  <th className="py-2.5 px-4 text-right">Profit</th>
                  <th className="py-2.5 px-4 text-right">Margin</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs">
                {topRevenueProducts.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="py-8 text-center text-slate-500">
                      No product records match current filters.
                    </td>
                  </tr>
                ) : (
                  topRevenueProducts.map((p, idx) => (
                    <tr key={p.productName} className="hover:bg-slate-50/80 transition-colors">
                      <td className="py-2.5 px-4 text-center font-mono tabular-nums text-slate-400">
                        {idx + 1}
                      </td>
                      <td className="py-2.5 px-4">
                        <div className="font-medium text-slate-900">{p.productName}</div>
                        <div className="text-[11px] text-slate-500">{p.category}</div>
                      </td>
                      <td className="py-2.5 px-4 text-right font-mono tabular-nums font-semibold text-[#0B1F3B]">
                        {formatWholeCurrency(p.revenue)}
                      </td>
                      <td className="py-2.5 px-4 text-right font-mono tabular-nums text-emerald-700">
                        {formatWholeCurrency(p.profit)}
                      </td>
                      <td className="py-2.5 px-4 text-right font-mono tabular-nums text-slate-700">
                        {formatPercent(p.marginPct)}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* Most Valuable Customers */}
      <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-100 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="text-base font-semibold text-[#0B1F3B]">Most Valuable Customers</h3>
            <p className="text-xs text-slate-500 mt-0.5">Top 10 accounts by cumulative revenue contribution</p>
          </div>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
                <th className="py-2.5 px-4 w-10 text-center">#</th>
                <th className="py-2.5 px-4">Customer Name</th>
                <th className="py-2.5 px-4">Segment</th>
                <th className="py-2.5 px-4">Region</th>
                <th className="py-2.5 px-4 text-right">Orders</th>
                <th className="py-2.5 px-4 text-right">Units</th>
                <th className="py-2.5 px-4 text-right">Total Revenue</th>
                <th className="py-2.5 px-4 text-right">Total Profit</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-xs">
              {mostValuableCustomers.length === 0 ? (
                <tr>
                  <td colSpan={8} className="py-8 text-center text-slate-500">
                    No customer records match current filters.
                  </td>
                </tr>
              ) : (
                mostValuableCustomers.map((c, idx) => (
                  <tr key={c.customerName} className="hover:bg-slate-50/80 transition-colors">
                    <td className="py-2.5 px-4 text-center font-mono tabular-nums text-slate-400">
                      {idx + 1}
                    </td>
                    <td className="py-2.5 px-4 font-medium text-slate-900">{c.customerName}</td>
                    <td className="py-2.5 px-4 text-slate-600">{c.customerSegment}</td>
                    <td className="py-2.5 px-4 text-slate-600">{c.region}</td>
                    <td className="py-2.5 px-4 text-right font-mono tabular-nums text-slate-700">
                      {formatNumber(c.orders)}
                    </td>
                    <td className="py-2.5 px-4 text-right font-mono tabular-nums text-slate-700">
                      {formatNumber(c.units)}
                    </td>
                    <td className="py-2.5 px-4 text-right font-mono tabular-nums font-semibold text-[#0B1F3B]">
                      {formatWholeCurrency(c.revenue)}
                    </td>
                    <td className="py-2.5 px-4 text-right font-mono tabular-nums text-emerald-700">
                      {formatWholeCurrency(c.profit)}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Full Insights Grid if >2 insights */}
      {insights.length > 2 && (
        <div className="bg-white border border-slate-200 rounded-lg p-5">
          <h3 className="text-base font-semibold text-[#0B1F3B] mb-3">Key Business Insights</h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {insights.map((ins) => (
              <div key={ins.title} className="p-3.5 rounded-md bg-slate-50 border border-slate-100">
                <div className="text-xs font-semibold text-[#0B1F3B]">{ins.title}</div>
                <p className="text-xs text-slate-600 mt-1 leading-relaxed">{ins.detail}</p>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
