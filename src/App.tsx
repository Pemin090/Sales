import Chart from 'chart.js/auto';
import {
  Award,
  BarChart3,
  ChevronDown,
  Database,
  Download,
  FileSpreadsheet,
  FileText,
  LayoutDashboard,
  Menu,
  RefreshCw,
  Table2,
  Upload,
  X,
} from 'lucide-react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ChartsGrid } from './components/ChartsGrid';
import { DataSourcesPanel } from './components/DataSourcesPanel';
import { FilterBar } from './components/FilterBar';
import { KpiGrid } from './components/KpiGrid';
import { TopPerformanceSection } from './components/TopPerformanceSection';
import { TransactionsTable } from './components/TransactionsTable';
import { generateSampleSalesData } from './data/sampleData';
import {
  DatabaseConnectionConfig,
  DataSourceMeta,
  FilterState,
  SalesRecord,
} from './types/sales';
import {
  applyFilters,
  calculateKpis,
  extractFilterOptions,
  generateDynamicInsights,
  getBestPerformingMonth,
  getCategoryBreakdown,
  getHighestRevenueRegion,
  getMonthlyTrend,
  getMostValuableCustomers,
  getRegionalAnalysis,
  getTopProductsByRevenue,
  getTopProductsByUnits,
} from './utils/analyticsEngine';
import {
  fetchFromDatabaseEndpoint,
  inferColumnMapping,
  normalizeAndValidateRows,
} from './utils/dataParser';
import {
  exportDashboardPdf,
  exportToCsv,
  exportToExcel,
} from './utils/exporters';

type NavSection = 'overview' | 'performance' | 'transactions' | 'sources';

const INITIAL_FILTERS: FilterState = {
  startDate: '',
  endDate: '',
  year: 'all',
  month: 'all',
  category: 'all',
  productName: 'all',
  region: 'all',
  customerSegment: 'all',
};

const STORAGE_CONNECTIONS_KEY = 'vantage_bi_db_connections_v1';

export default function App() {
  const sampleDataset = useMemo(() => generateSampleSalesData(), []);

  const [records, setRecords] = useState<SalesRecord[]>(sampleDataset);
  const [sourceMeta, setSourceMeta] = useState<DataSourceMeta>(() => ({
    name: 'Sample Enterprise Sales Dataset (2025–2026)',
    type: 'sample',
    loadedAt: new Date().toLocaleTimeString(),
    rowCount: sampleDataset.length,
    skippedRows: 0,
    warnings: [],
  }));

  const [savedConnections, setSavedConnections] = useState<DatabaseConnectionConfig[]>(() => {
    try {
      const raw = localStorage.getItem(STORAGE_CONNECTIONS_KEY);
      return raw ? (JSON.parse(raw) as DatabaseConnectionConfig[]) : [];
    } catch {
      return [];
    }
  });

  const [activeNav, setActiveNav] = useState<NavSection>('overview');
  const [filters, setFilters] = useState<FilterState>(INITIAL_FILTERS);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [uploadModalOpen, setUploadModalOpen] = useState(false);
  const [exportMenuOpen, setExportMenuOpen] = useState(false);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [statusNotice, setStatusNotice] = useState<string | null>(null);

  const chartRegistryRef = useRef<Map<string, { title: string; chart: Chart }>>(new Map());
  const exportMenuRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const handleOutsideClick = (e: MouseEvent) => {
      if (exportMenuRef.current && !exportMenuRef.current.contains(e.target as Node)) {
        setExportMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutsideClick);
    return () => document.removeEventListener('mousedown', handleOutsideClick);
  }, []);

  const handleSaveConnections = useCallback((next: DatabaseConnectionConfig[]) => {
    setSavedConnections(next);
    try {
      localStorage.setItem(STORAGE_CONNECTIONS_KEY, JSON.stringify(next));
    } catch {
      // Ignore storage quota errors
    }
  }, []);

  const handleRegisterChart = useCallback(
    (id: string, title: string, chart: Chart | null) => {
      if (chart) {
        chartRegistryRef.current.set(id, { title, chart });
      } else {
        chartRegistryRef.current.delete(id);
      }
    },
    []
  );

  // Derived filter options & filtered records
  const filterOptions = useMemo(() => extractFilterOptions(records), [records]);
  const filteredRecords = useMemo(() => applyFilters(records, filters), [records, filters]);

  // Dynamic KPIs & Analytical Aggregations
  const kpis = useMemo(() => calculateKpis(filteredRecords), [filteredRecords]);
  const monthlyTrend = useMemo(() => getMonthlyTrend(filteredRecords), [filteredRecords]);
  const categories = useMemo(() => getCategoryBreakdown(filteredRecords), [filteredRecords]);
  const topRevenueProducts = useMemo(
    () => getTopProductsByRevenue(filteredRecords, 10),
    [filteredRecords]
  );
  const topSellingProducts = useMemo(
    () => getTopProductsByUnits(filteredRecords, 10),
    [filteredRecords]
  );
  const regionalAnalysis = useMemo(
    () => getRegionalAnalysis(filteredRecords),
    [filteredRecords]
  );
  const mostValuableCustomers = useMemo(
    () => getMostValuableCustomers(filteredRecords, 10),
    [filteredRecords]
  );
  const bestPerformingMonth = useMemo(
    () => getBestPerformingMonth(monthlyTrend),
    [monthlyTrend]
  );
  const highestRevenueRegion = useMemo(
    () => getHighestRevenueRegion(regionalAnalysis),
    [regionalAnalysis]
  );
  const insights = useMemo(
    () =>
      generateDynamicInsights(
        filteredRecords,
        kpis,
        monthlyTrend,
        regionalAnalysis,
        topRevenueProducts,
        categories
      ),
    [filteredRecords, kpis, monthlyTrend, regionalAnalysis, topRevenueProducts, categories]
  );

  const showNotice = useCallback((msg: string) => {
    setStatusNotice(msg);
    setTimeout(() => {
      setStatusNotice((curr) => (curr === msg ? null : curr));
    }, 4000);
  }, []);

  const handleDatasetLoaded = useCallback(
    (nextRecords: SalesRecord[], nextMeta: DataSourceMeta) => {
      setRecords(nextRecords);
      setSourceMeta(nextMeta);
      setFilters(INITIAL_FILTERS);
      showNotice(`Loaded ${nextRecords.length.toLocaleString()} records from ${nextMeta.name}.`);
    },
    [showNotice]
  );

  const handleResetSample = useCallback(() => {
    setRecords(sampleDataset);
    setSourceMeta({
      name: 'Sample Enterprise Sales Dataset (2025–2026)',
      type: 'sample',
      loadedAt: new Date().toLocaleTimeString(),
      rowCount: sampleDataset.length,
      skippedRows: 0,
      warnings: [],
    });
    setFilters(INITIAL_FILTERS);
    showNotice('Sample enterprise sales dataset restored.');
  }, [sampleDataset, showNotice]);

  const handleRefreshDashboard = async () => {
    setIsRefreshing(true);
    try {
      if (sourceMeta.type === 'database' && sourceMeta.connectionId) {
        const conn = savedConnections.find((c) => c.id === sourceMeta.connectionId);
        if (conn) {
          const parsed = await fetchFromDatabaseEndpoint(conn);
          const mapping = inferColumnMapping(parsed.headers);
          const result = normalizeAndValidateRows(parsed.rows, mapping);
          if (result.records.length > 0) {
            setRecords(result.records);
            setSourceMeta({
              ...sourceMeta,
              loadedAt: new Date().toLocaleTimeString(),
              rowCount: result.records.length,
              skippedRows: result.skippedRows,
              warnings: result.warnings,
            });
            showNotice(`Synced ${result.records.length.toLocaleString()} live rows from ${conn.name}.`);
            return;
          }
        }
      }
      setSourceMeta((prev) => ({ ...prev, loadedAt: new Date().toLocaleTimeString() }));
      showNotice('Dashboard metrics and visualizations refreshed.');
    } catch (err) {
      showNotice(err instanceof Error ? err.message : 'Refresh failed.');
    } finally {
      setTimeout(() => setIsRefreshing(false), 250);
    }
  };

  const handleExportPdf = () => {
    setExportMenuOpen(false);
    const chartImages: { title: string; dataUrl: string }[] = [];
    chartRegistryRef.current.forEach(({ title, chart }) => {
      try {
        const dataUrl = chart.toBase64Image('image/png', 1);
        if (dataUrl && dataUrl.startsWith('data:image')) {
          chartImages.push({ title, dataUrl });
        }
      } catch {
        // Skip unready canvas
      }
    });

    exportDashboardPdf({
      datasetName: sourceMeta.name,
      filters,
      kpis,
      topRevenueProducts,
      regionalAnalysis,
      topCustomers: mostValuableCustomers,
      records: filteredRecords,
      chartImages,
    });
    showNotice('Executive PDF report downloaded.');
  };

  const handleExportExcel = () => {
    setExportMenuOpen(false);
    exportToExcel(filteredRecords, kpis, topRevenueProducts, regionalAnalysis);
    showNotice('Excel workbook (.xlsx) downloaded.');
  };

  const handleExportCsv = () => {
    setExportMenuOpen(false);
    exportToCsv(filteredRecords);
    showNotice('Filtered transactions CSV downloaded.');
  };

  const navItems: { id: NavSection; label: string; icon: typeof LayoutDashboard }[] = [
    { id: 'overview', label: 'Overview', icon: LayoutDashboard },
    { id: 'performance', label: 'Top Performance', icon: Award },
    { id: 'transactions', label: 'Transactions', icon: Table2 },
    { id: 'sources', label: 'Data Sources', icon: Database },
  ];

  const pageTitleMap: Record<NavSection, { title: string; subtitle: string }> = {
    overview: {
      title: 'Sales & Revenue Overview',
      subtitle: 'Dynamic KPIs, revenue trends, category mix, and regional comparisons',
    },
    performance: {
      title: 'Top Performance Analysis',
      subtitle: 'Leading products, peak regions, best months, and most valuable customers',
    },
    transactions: {
      title: 'Sales Transactions Ledger',
      subtitle: 'Searchable, sortable line-item transaction records',
    },
    sources: {
      title: 'Data Import & Connections',
      subtitle: 'Upload Excel/CSV files, map columns, or connect external database endpoints',
    },
  };

  return (
    <div className="min-h-screen flex bg-[#F8FAFC] text-slate-900">
      {/* Mobile Sidebar Backdrop */}
      {mobileMenuOpen && (
        <div
          className="fixed inset-0 bg-slate-900/50 z-40 lg:hidden"
          onClick={() => setMobileMenuOpen(false)}
          aria-hidden="true"
        />
      )}

      {/* Sidebar Navigation */}
      <aside
        aria-label="Primary Navigation"
        className={`fixed lg:sticky top-0 left-0 z-50 h-screen w-64 shrink-0 bg-[#0A192F] text-white flex flex-col border-r border-slate-800 transition-transform duration-200 ease-out ${
          mobileMenuOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'
        }`}
      >
        <div className="h-16 px-5 flex items-center justify-between border-b border-slate-800/80">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-md bg-blue-600 flex items-center justify-center shrink-0">
              <BarChart3 className="w-4 h-4 text-white" />
            </div>
            <span className="font-display font-bold text-base tracking-tight whitespace-nowrap">
              Vantage BI
            </span>
          </div>
          <button
            type="button"
            onClick={() => setMobileMenuOpen(false)}
            aria-label="Close navigation menu"
            className="p-1.5 rounded text-slate-400 hover:text-white lg:hidden cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <nav className="flex-1 px-3 py-5 space-y-1 overflow-y-auto">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = activeNav === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  setActiveNav(item.id);
                  setMobileMenuOpen(false);
                }}
                className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-md text-sm font-medium transition-colors cursor-pointer whitespace-nowrap ${
                  active
                    ? 'bg-blue-700 text-white'
                    : 'text-slate-300 hover:bg-white/5 hover:text-white'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>

        <div className="p-4 border-t border-slate-800/80 text-xs space-y-2">
          <div className="text-slate-400">Active Dataset</div>
          <div className="font-medium text-slate-100 truncate" title={sourceMeta.name}>
            {sourceMeta.name}
          </div>
          <div className="text-slate-400 tabular-nums">
            {records.length.toLocaleString()} total rows · {filteredRecords.length.toLocaleString()} filtered
          </div>
          <button
            type="button"
            onClick={() => {
              setUploadModalOpen(true);
              setMobileMenuOpen(false);
            }}
            className="mt-2 w-full inline-flex items-center justify-center gap-2 px-3 py-2 rounded-md bg-white/10 hover:bg-white/15 text-white font-medium transition-colors cursor-pointer"
          >
            <Upload className="w-3.5 h-3.5" />
            Import New Data
          </button>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Top Header */}
        <header className="sticky top-0 z-30 h-16 bg-white border-b border-slate-200 px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Open navigation menu"
              className="p-2 rounded-md border border-slate-200 text-slate-700 hover:bg-slate-50 lg:hidden cursor-pointer"
            >
              <Menu className="w-4 h-4" />
            </button>
            <div className="min-w-0">
              <h1 className="text-base sm:text-lg font-bold text-[#0B1F3B] truncate">
                {pageTitleMap[activeNav].title}
              </h1>
              <p className="hidden sm:block text-xs text-slate-500 truncate">
                {pageTitleMap[activeNav].subtitle}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={handleRefreshDashboard}
              title="Refresh dashboard calculations"
              className="inline-flex items-center gap-1.5 h-9 px-3 text-xs font-medium rounded-md border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 hover:text-[#0B1F3B] transition-colors cursor-pointer whitespace-nowrap"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${isRefreshing ? 'animate-spin' : ''}`} />
              <span className="hidden sm:inline">Refresh</span>
            </button>

            <button
              type="button"
              onClick={() => setUploadModalOpen(true)}
              className="inline-flex items-center gap-1.5 h-9 px-3 text-xs font-medium rounded-md border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 hover:text-[#0B1F3B] transition-colors cursor-pointer whitespace-nowrap"
            >
              <Upload className="w-3.5 h-3.5" />
              <span className="hidden md:inline">Upload Dataset</span>
            </button>

            <div className="relative" ref={exportMenuRef}>
              <button
                type="button"
                onClick={() => setExportMenuOpen((o) => !o)}
                aria-expanded={exportMenuOpen}
                className="inline-flex items-center gap-1.5 h-9 px-3.5 text-xs font-medium rounded-md bg-[#0B1F3B] text-white hover:bg-[#132F57] transition-colors cursor-pointer whitespace-nowrap"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Export Report</span>
                <ChevronDown className="w-3.5 h-3.5 opacity-80" />
              </button>

              {exportMenuOpen && (
                <div className="absolute right-0 mt-1.5 w-52 bg-white border border-slate-200 rounded-md shadow-lg py-1 z-50">
                  <button
                    type="button"
                    onClick={handleExportPdf}
                    className="w-full px-3.5 py-2 text-left text-xs text-slate-700 hover:bg-slate-50 hover:text-[#0B1F3B] flex items-center gap-2.5 cursor-pointer"
                  >
                    <FileText className="w-4 h-4 text-blue-700" />
                    <span>Download PDF Report</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleExportExcel}
                    className="w-full px-3.5 py-2 text-left text-xs text-slate-700 hover:bg-slate-50 hover:text-[#0B1F3B] flex items-center gap-2.5 cursor-pointer"
                  >
                    <FileSpreadsheet className="w-4 h-4 text-emerald-700" />
                    <span>Export Excel (.xlsx)</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleExportCsv}
                    className="w-full px-3.5 py-2 text-left text-xs text-slate-700 hover:bg-slate-50 hover:text-[#0B1F3B] flex items-center gap-2.5 cursor-pointer"
                  >
                    <Download className="w-4 h-4 text-slate-600" />
                    <span>Export CSV (.csv)</span>
                  </button>
                </div>
              )}
            </div>
          </div>
        </header>

        {/* Workspace Canvas */}
        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-[1600px] w-full mx-auto space-y-6">
          {/* Status / Sample Dataset Bar */}
          {statusNotice && (
            <div
              role="status"
              className="px-4 py-2.5 rounded-md bg-blue-50 border border-blue-200 text-xs font-medium text-[#0B1F3B] flex items-center justify-between gap-3"
            >
              <span>{statusNotice}</span>
              <button
                type="button"
                onClick={() => setStatusNotice(null)}
                className="text-slate-500 hover:text-slate-800 cursor-pointer"
                aria-label="Dismiss notice"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          )}

          {sourceMeta.type === 'sample' && activeNav !== 'sources' && (
            <div className="px-4 py-3 rounded-lg bg-white border border-slate-200 flex flex-wrap items-center justify-between gap-3">
              <div className="text-xs text-slate-600">
                <span className="font-semibold text-[#0B1F3B]">Sample Dataset Active: </span>
                Exploring {records.length.toLocaleString()} preloaded sales transactions across 5 regions and 5 product categories. Upload your own Excel or CSV file anytime.
              </div>
              <button
                type="button"
                onClick={() => setUploadModalOpen(true)}
                className="text-xs font-semibold text-blue-700 hover:text-blue-900 whitespace-nowrap cursor-pointer"
              >
                Upload Excel / CSV →
              </button>
            </div>
          )}

          {/* Filters stay visible across Overview, Performance, and Transactions */}
          {activeNav !== 'sources' && (
            <FilterBar
              filters={filters}
              onChange={setFilters}
              onReset={() => setFilters(INITIAL_FILTERS)}
              options={filterOptions}
              filteredCount={filteredRecords.length}
              totalCount={records.length}
            />
          )}

          {activeNav === 'overview' && (
            <>
              <KpiGrid kpis={kpis} recordCount={filteredRecords.length} />

              {filteredRecords.length === 0 ? (
                <div className="bg-white border border-slate-200 rounded-lg p-12 text-center">
                  <h3 className="text-base font-semibold text-[#0B1F3B]">No matching sales records</h3>
                  <p className="text-xs text-slate-500 mt-1 max-w-md mx-auto">
                    Your current filter combination returned zero transactions. Reset filters to restore KPIs and charts.
                  </p>
                  <button
                    type="button"
                    onClick={() => setFilters(INITIAL_FILTERS)}
                    className="mt-4 px-4 py-2 text-xs font-medium rounded-md bg-[#0B1F3B] text-white hover:bg-[#132F57] cursor-pointer"
                  >
                    Reset All Filters
                  </button>
                </div>
              ) : (
                <>
                  <ChartsGrid
                    monthlyTrend={monthlyTrend}
                    categories={categories}
                    topProducts={topRevenueProducts}
                    regionalAnalysis={regionalAnalysis}
                    onRegisterChart={handleRegisterChart}
                  />

                  <TopPerformanceSection
                    topSellingProducts={topSellingProducts}
                    topRevenueProducts={topRevenueProducts}
                    highestRevenueRegion={highestRevenueRegion}
                    bestPerformingMonth={bestPerformingMonth}
                    mostValuableCustomers={mostValuableCustomers}
                    insights={insights}
                  />
                </>
              )}
            </>
          )}

          {activeNav === 'performance' && (
            <>
              <KpiGrid kpis={kpis} recordCount={filteredRecords.length} />
              <TopPerformanceSection
                topSellingProducts={topSellingProducts}
                topRevenueProducts={topRevenueProducts}
                highestRevenueRegion={highestRevenueRegion}
                bestPerformingMonth={bestPerformingMonth}
                mostValuableCustomers={mostValuableCustomers}
                insights={insights}
              />
            </>
          )}

          {activeNav === 'transactions' && (
            <TransactionsTable
              records={filteredRecords}
              onExportCsv={handleExportCsv}
              onExportExcel={handleExportExcel}
            />
          )}

          {activeNav === 'sources' && (
            <DataSourcesPanel
              currentMeta={sourceMeta}
              sampleRecords={sampleDataset}
              savedConnections={savedConnections}
              onSaveConnections={handleSaveConnections}
              onDatasetLoaded={handleDatasetLoaded}
              onResetSample={handleResetSample}
            />
          )}
        </main>
      </div>

      {/* Upload / Data Import Modal */}
      {uploadModalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Import Sales Dataset"
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60"
        >
          <div className="bg-[#F8FAFC] border border-slate-200 rounded-xl w-full max-w-4xl max-h-[90vh] flex flex-col overflow-hidden shadow-2xl">
            <div className="px-6 py-4 bg-white border-b border-slate-200 flex items-center justify-between">
              <div>
                <h2 className="text-base font-bold text-[#0B1F3B]">Import Sales & Revenue Dataset</h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Upload Excel (.xlsx, .xls), CSV (.csv), or connect to a configured database endpoint
                </p>
              </div>
              <button
                type="button"
                onClick={() => setUploadModalOpen(false)}
                aria-label="Close import modal"
                className="p-1.5 rounded-md text-slate-500 hover:text-slate-900 hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-6 overflow-y-auto">
              <DataSourcesPanel
                currentMeta={sourceMeta}
                sampleRecords={sampleDataset}
                savedConnections={savedConnections}
                onSaveConnections={handleSaveConnections}
                onDatasetLoaded={handleDatasetLoaded}
                onResetSample={handleResetSample}
                onCloseModal={() => setUploadModalOpen(false)}
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
