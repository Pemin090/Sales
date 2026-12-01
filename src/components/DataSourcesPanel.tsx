import {
  AlertCircle,
  CheckCircle2,
  Database,
  Download,
  FileSpreadsheet,
  Plus,
  RefreshCw,
  Trash2,
  Upload,
} from 'lucide-react';
import React, { useRef, useState } from 'react';
import {
  CanonicalField,
  ColumnMapping,
  DatabaseConnectionConfig,
  DataSourceMeta,
  SalesRecord,
} from '../types/sales';
import {
  extractExcelSheet,
  fetchFromDatabaseEndpoint,
  inferColumnMapping,
  normalizeAndValidateRows,
  ParsedRawDataset,
  parseCsvFile,
  parseExcelFile,
} from '../utils/dataParser';
import { downloadSampleTemplate } from '../utils/exporters';

interface DataSourcesPanelProps {
  currentMeta: DataSourceMeta;
  sampleRecords: SalesRecord[];
  savedConnections: DatabaseConnectionConfig[];
  onSaveConnections: (connections: DatabaseConnectionConfig[]) => void;
  onDatasetLoaded: (records: SalesRecord[], meta: DataSourceMeta) => void;
  onResetSample: () => void;
  onCloseModal?: () => void;
}

const CANONICAL_FIELDS: { key: CanonicalField; label: string; required?: boolean }[] = [
  { key: 'orderDate', label: 'Order Date', required: true },
  { key: 'revenue', label: 'Revenue (or Price)', required: true },
  { key: 'orderId', label: 'Order ID' },
  { key: 'productName', label: 'Product Name' },
  { key: 'category', label: 'Category' },
  { key: 'quantity', label: 'Quantity' },
  { key: 'unitPrice', label: 'Unit Price' },
  { key: 'profit', label: 'Profit' },
  { key: 'cost', label: 'Cost (used if Profit missing)' },
  { key: 'region', label: 'Region' },
  { key: 'customerName', label: 'Customer Name' },
  { key: 'customerSegment', label: 'Customer Segment' },
];

export function DataSourcesPanel({
  currentMeta,
  sampleRecords,
  savedConnections,
  onSaveConnections,
  onDatasetLoaded,
  onResetSample,
  onCloseModal,
}: DataSourcesPanelProps) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [activeTab, setActiveTab] = useState<'files' | 'database'>('files');
  const [isDragging, setIsDragging] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Staged dataset awaiting column mapping confirmation
  const [stagedData, setStagedData] = useState<ParsedRawDataset | null>(null);
  const [stagedSourceType, setStagedSourceType] = useState<'excel' | 'csv' | 'database'>('csv');
  const [stagedConnectionId, setStagedConnectionId] = useState<string | undefined>(undefined);
  const [mapping, setMapping] = useState<ColumnMapping>({});

  // Database connection form state
  const [connName, setConnName] = useState('');
  const [connEngine, setConnEngine] =
    useState<DatabaseConnectionConfig['engine']>('PostgreSQL / PostgREST');
  const [connUrl, setConnUrl] = useState('');
  const [connAuthHeader, setConnAuthHeader] = useState('Authorization');
  const [connAuthValue, setConnAuthValue] = useState('');
  const [connDataPath, setConnDataPath] = useState('');

  const handleFileProcess = async (file: File) => {
    setErrorMsg(null);
    setIsLoading(true);
    try {
      const ext = file.name.split('.').pop()?.toLowerCase();
      let parsed: ParsedRawDataset;
      if (ext === 'csv') {
        parsed = await parseCsvFile(file);
        setStagedSourceType('csv');
      } else if (ext === 'xlsx' || ext === 'xls') {
        parsed = await parseExcelFile(file);
        setStagedSourceType('excel');
      } else {
        throw new Error('Unsupported file format. Please upload .xlsx, .xls, or .csv files.');
      }
      setStagedConnectionId(undefined);
      setStagedData(parsed);
      setMapping(inferColumnMapping(parsed.headers));
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to parse uploaded file.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleSheetChange = (sheetName: string) => {
    if (!stagedData?.workbook) return;
    setErrorMsg(null);
    try {
      const next = extractExcelSheet(stagedData.workbook, sheetName, stagedData.fileName);
      setStagedData(next);
      setMapping(inferColumnMapping(next.headers));
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to switch Excel worksheet.');
    }
  };

  const handleApplyStagedDataset = () => {
    if (!stagedData) return;
    setErrorMsg(null);

    if (!mapping.orderDate) {
      setErrorMsg('Please map a column to "Order Date" before importing.');
      return;
    }
    if (!mapping.revenue && !mapping.unitPrice) {
      setErrorMsg('Please map either "Revenue" or "Unit Price" before importing.');
      return;
    }

    const result = normalizeAndValidateRows(stagedData.rows, mapping);
    if (result.records.length === 0) {
      setErrorMsg(
        'No valid sales rows could be extracted with the selected column mapping. Check date and numeric columns.'
      );
      return;
    }

    onDatasetLoaded(result.records, {
      name: stagedData.activeSheet
        ? `${stagedData.fileName} (${stagedData.activeSheet})`
        : stagedData.fileName,
      type: stagedSourceType,
      loadedAt: new Date().toLocaleTimeString(),
      rowCount: result.records.length,
      skippedRows: result.skippedRows,
      warnings: result.warnings,
      connectionId: stagedConnectionId,
    });

    setStagedData(null);
    onCloseModal?.();
  };

  const handleSaveConnection = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    if (!connName.trim() || !connUrl.trim()) {
      setErrorMsg('Connection Name and Endpoint URL are required.');
      return;
    }

    const newConn: DatabaseConnectionConfig = {
      id: `db-${Date.now()}`,
      name: connName.trim(),
      engine: connEngine,
      endpointUrl: connUrl.trim(),
      authHeaderName: connAuthHeader.trim(),
      authHeaderValue: connAuthValue.trim(),
      dataPath: connDataPath.trim(),
    };

    onSaveConnections([...savedConnections, newConn]);
    setConnName('');
    setConnUrl('');
    setConnAuthValue('');
    setConnDataPath('');
  };

  const handleSyncConnection = async (conn: DatabaseConnectionConfig) => {
    setErrorMsg(null);
    setIsLoading(true);
    try {
      const parsed = await fetchFromDatabaseEndpoint(conn);
      setStagedSourceType('database');
      setStagedConnectionId(conn.id);
      setStagedData(parsed);
      setMapping(inferColumnMapping(parsed.headers));

      onSaveConnections(
        savedConnections.map((c) =>
          c.id === conn.id ? { ...c, lastSyncedAt: new Date().toLocaleString() } : c
        )
      );
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Database endpoint connection failed.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleDeleteConnection = (id: string) => {
    onSaveConnections(savedConnections.filter((c) => c.id !== id));
  };

  return (
    <div className="space-y-6">
      {/* Active Dataset Summary */}
      <div className="bg-white border border-slate-200 rounded-lg p-5">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <div className="text-xs font-medium text-slate-500">Active Data Source</div>
            <h3 className="text-lg font-semibold text-[#0B1F3B] mt-1">{currentMeta.name}</h3>
            <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-slate-500 tabular-nums">
              <span className="capitalize">{currentMeta.type} Source</span>
              <span aria-hidden="true">·</span>
              <span>{currentMeta.rowCount.toLocaleString()} valid rows</span>
              <span aria-hidden="true">·</span>
              <span>{currentMeta.skippedRows.toLocaleString()} skipped</span>
              <span aria-hidden="true">·</span>
              <span>Loaded {currentMeta.loadedAt}</span>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => downloadSampleTemplate('csv', sampleRecords)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md border border-slate-200 text-slate-700 hover:bg-slate-50 cursor-pointer whitespace-nowrap"
            >
              <Download className="w-3.5 h-3.5" />
              Sample CSV
            </button>
            <button
              type="button"
              onClick={() => downloadSampleTemplate('xlsx', sampleRecords)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md border border-slate-200 text-slate-700 hover:bg-slate-50 cursor-pointer whitespace-nowrap"
            >
              <Download className="w-3.5 h-3.5" />
              Sample Excel
            </button>
            {currentMeta.type !== 'sample' && (
              <button
                type="button"
                onClick={() => {
                  onResetSample();
                  onCloseModal?.();
                }}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md bg-slate-100 text-slate-800 hover:bg-slate-200 cursor-pointer whitespace-nowrap"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                Load Sample Dataset
              </button>
            )}
          </div>
        </div>

        {currentMeta.warnings.length > 0 && (
          <div className="mt-4 p-3 rounded-md bg-amber-50 border border-amber-200 text-xs text-amber-900 space-y-1">
            <div className="font-semibold">Validation Notes</div>
            {currentMeta.warnings.map((w, i) => (
              <div key={i}>{w}</div>
            ))}
          </div>
        )}
      </div>

      {/* Mode Switcher */}
      <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg w-fit">
        <button
          type="button"
          onClick={() => setActiveTab('files')}
          className={`inline-flex items-center gap-2 px-4 py-2 text-xs font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap ${
            activeTab === 'files'
              ? 'bg-white text-[#0B1F3B] shadow-xs'
              : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          <FileSpreadsheet className="w-4 h-4" />
          Excel & CSV Upload
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('database')}
          className={`inline-flex items-center gap-2 px-4 py-2 text-xs font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap ${
            activeTab === 'database'
              ? 'bg-white text-[#0B1F3B] shadow-xs'
              : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          <Database className="w-4 h-4" />
          Database Connections
        </button>
      </div>

      {errorMsg && (
        <div
          role="alert"
          className="flex items-start gap-2.5 p-3.5 rounded-lg bg-red-50 border border-red-200 text-xs text-red-800"
        >
          <AlertCircle className="w-4 h-4 shrink-0 text-red-600 mt-0.5" />
          <div>{errorMsg}</div>
        </div>
      )}

      {/* Excel & CSV Uploader */}
      {activeTab === 'files' && (
        <div className="bg-white border border-slate-200 rounded-lg p-6">
          <input
            ref={fileInputRef}
            type="file"
            accept=".xlsx,.xls,.csv"
            className="hidden"
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (file) handleFileProcess(file);
              e.target.value = '';
            }}
          />

          <div
            onDragOver={(e) => {
              e.preventDefault();
              setIsDragging(true);
            }}
            onDragLeave={() => setIsDragging(false)}
            onDrop={(e) => {
              e.preventDefault();
              setIsDragging(false);
              const file = e.dataTransfer.files?.[0];
              if (file) handleFileProcess(file);
            }}
            onClick={() => fileInputRef.current?.click()}
            role="button"
            tabIndex={0}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') fileInputRef.current?.click();
            }}
            className={`border-2 border-dashed rounded-lg p-8 text-center transition-colors cursor-pointer ${
              isDragging
                ? 'border-blue-700 bg-blue-50/50'
                : 'border-slate-300 hover:border-blue-600 hover:bg-slate-50/70'
            }`}
          >
            <Upload className="w-8 h-8 text-[#0B1F3B] mx-auto mb-3" />
            <div className="text-sm font-semibold text-[#0B1F3B]">
              {isLoading ? 'Parsing spreadsheet...' : 'Drop an Excel (.xlsx, .xls) or CSV (.csv) file here'}
            </div>
            <p className="text-xs text-slate-500 mt-1">
              Or click to browse from your computer. Powered by SheetJS and PapaParse with automatic schema detection.
            </p>
          </div>
        </div>
      )}

      {/* Database Connections Tab */}
      {activeTab === 'database' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <form
            onSubmit={handleSaveConnection}
            className="bg-white border border-slate-200 rounded-lg p-5 space-y-4"
          >
            <div>
              <h4 className="text-sm font-semibold text-[#0B1F3B]">Configure Database Endpoint</h4>
              <p className="text-xs text-slate-500 mt-0.5">
                Connect to a configured PostgreSQL/PostgREST, REST JSON API, or SQL HTTP gateway returning sales records.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Connection Name
                </label>
                <input
                  type="text"
                  value={connName}
                  onChange={(e) => setConnName(e.target.value)}
                  placeholder="e.g. Production Warehouse"
                  className="w-full h-9 px-3 text-xs border border-slate-200 rounded-md focus:outline-none focus:border-blue-700"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Connector Type
                </label>
                <select
                  value={connEngine}
                  onChange={(e) => setConnEngine(e.target.value as DatabaseConnectionConfig['engine'])}
                  className="w-full h-9 px-2.5 text-xs border border-slate-200 rounded-md bg-white focus:outline-none focus:border-blue-700"
                >
                  <option value="PostgreSQL / PostgREST">PostgreSQL / PostgREST</option>
                  <option value="REST JSON API">REST JSON API</option>
                  <option value="Custom SQL Gateway">Custom SQL Gateway</option>
                </select>
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Endpoint URL (HTTPS / HTTP)
              </label>
              <input
                type="url"
                value={connUrl}
                onChange={(e) => setConnUrl(e.target.value)}
                placeholder="https://api.example.com/rest/v1/sales_orders"
                className="w-full h-9 px-3 text-xs border border-slate-200 rounded-md focus:outline-none focus:border-blue-700 font-mono"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Auth Header Name (optional)
                </label>
                <input
                  type="text"
                  value={connAuthHeader}
                  onChange={(e) => setConnAuthHeader(e.target.value)}
                  placeholder="Authorization or apikey"
                  className="w-full h-9 px-3 text-xs border border-slate-200 rounded-md focus:outline-none focus:border-blue-700 font-mono"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Auth Token / Key (optional)
                </label>
                <input
                  type="password"
                  value={connAuthValue}
                  onChange={(e) => setConnAuthValue(e.target.value)}
                  placeholder="Bearer ..."
                  className="w-full h-9 px-3 text-xs border border-slate-200 rounded-md focus:outline-none focus:border-blue-700 font-mono"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                JSON Array Path (optional)
              </label>
              <input
                type="text"
                value={connDataPath}
                onChange={(e) => setConnDataPath(e.target.value)}
                placeholder="Leave blank if root is array, or e.g. data.rows"
                className="w-full h-9 px-3 text-xs border border-slate-200 rounded-md focus:outline-none focus:border-blue-700 font-mono"
              />
            </div>

            <button
              type="submit"
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium rounded-md bg-[#0B1F3B] text-white hover:bg-[#132F57] transition-colors cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              Save Connection Profile
            </button>
          </form>

          <div className="bg-white border border-slate-200 rounded-lg p-5">
            <h4 className="text-sm font-semibold text-[#0B1F3B] mb-1">Configured Connections</h4>
            <p className="text-xs text-slate-500 mb-4">
              Fetch live records from any configured endpoint into the dashboard.
            </p>

            {savedConnections.length === 0 ? (
              <div className="py-10 text-center border border-dashed border-slate-200 rounded-md px-4">
                <Database className="w-6 h-6 text-slate-400 mx-auto mb-2" />
                <div className="text-xs font-medium text-slate-700">No database connections configured</div>
                <p className="text-xs text-slate-500 mt-1">
                  Add a REST/PostgREST/SQL gateway endpoint on the left to connect external sales tables.
                </p>
              </div>
            ) : (
              <div className="space-y-3">
                {savedConnections.map((conn) => (
                  <div
                    key={conn.id}
                    className="p-3.5 rounded-md border border-slate-200 flex flex-wrap items-center justify-between gap-3"
                  >
                    <div className="min-w-0">
                      <div className="text-xs font-semibold text-[#0B1F3B] truncate">{conn.name}</div>
                      <div className="text-[11px] text-slate-500 truncate font-mono mt-0.5">
                        {conn.engine} · {conn.endpointUrl}
                      </div>
                      {conn.lastSyncedAt && (
                        <div className="text-[11px] text-slate-400 mt-0.5">
                          Last synced: {conn.lastSyncedAt}
                        </div>
                      )}
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        disabled={isLoading}
                        onClick={() => handleSyncConnection(conn)}
                        className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-medium rounded bg-blue-700 text-white hover:bg-blue-800 disabled:opacity-50 cursor-pointer"
                      >
                        <RefreshCw className="w-3 h-3" />
                        Fetch Data
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeleteConnection(conn.id)}
                        aria-label={`Remove ${conn.name}`}
                        className="p-1.5 rounded border border-slate-200 text-slate-500 hover:text-red-600 hover:border-red-200 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Staged Dataset Column Mapper & Preview */}
      {stagedData && (
        <div className="bg-white border border-blue-200 rounded-lg p-5 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-4 pb-3 border-b border-slate-100">
            <div>
              <div className="flex items-center gap-2 text-sm font-semibold text-[#0B1F3B]">
                <CheckCircle2 className="w-4 h-4 text-blue-700" />
                <span>Schema Mapping & Validation Preview: {stagedData.fileName}</span>
              </div>
              <p className="text-xs text-slate-500 mt-0.5 tabular-nums">
                {stagedData.rows.length.toLocaleString()} raw rows detected · {stagedData.headers.length} columns
              </p>
            </div>

            {stagedData.sheetNames && stagedData.sheetNames.length > 1 && (
              <div className="flex items-center gap-2">
                <label htmlFor="excel-sheet-select" className="text-xs font-medium text-slate-600">
                  Worksheet:
                </label>
                <select
                  id="excel-sheet-select"
                  value={stagedData.activeSheet}
                  onChange={(e) => handleSheetChange(e.target.value)}
                  className="h-8 px-2.5 text-xs border border-slate-200 rounded-md bg-white text-slate-800"
                >
                  {stagedData.sheetNames.map((sheet) => (
                    <option key={sheet} value={sheet}>
                      {sheet}
                    </option>
                  ))}
                </select>
              </div>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            {CANONICAL_FIELDS.map((field) => (
              <div key={field.key}>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  {field.label}
                  {field.required && <span className="text-red-600 ml-0.5">*</span>}
                </label>
                <select
                  value={mapping[field.key] || ''}
                  onChange={(e) =>
                    setMapping((prev) => ({
                      ...prev,
                      [field.key]: e.target.value || undefined,
                    }))
                  }
                  className="w-full h-9 px-2.5 text-xs bg-white border border-slate-200 rounded-md text-slate-800 focus:outline-none focus:border-blue-700"
                >
                  <option value="">-- Not Mapped --</option>
                  {stagedData.headers.map((h) => (
                    <option key={h} value={h}>
                      {h}
                    </option>
                  ))}
                </select>
              </div>
            ))}
          </div>

          {/* 5-row Raw Preview */}
          <div className="overflow-x-auto border border-slate-200 rounded-md">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200">
                  {stagedData.headers.slice(0, 8).map((h) => (
                    <th key={h} className="py-2 px-3 font-semibold text-slate-600 whitespace-nowrap">
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {stagedData.rows.slice(0, 5).map((row, idx) => (
                  <tr key={idx}>
                    {stagedData.headers.slice(0, 8).map((h) => (
                      <td key={h} className="py-2 px-3 text-slate-700 whitespace-nowrap max-w-[180px] truncate">
                        {String(row[h] ?? '')}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="flex flex-wrap items-center justify-end gap-3">
            <button
              type="button"
              onClick={() => setStagedData(null)}
              className="px-4 py-2 text-xs font-medium rounded-md border border-slate-200 text-slate-700 hover:bg-slate-50 cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={handleApplyStagedDataset}
              className="px-4 py-2 text-xs font-medium rounded-md bg-[#0B1F3B] text-white hover:bg-[#132F57] cursor-pointer"
            >
              Import & Analyze Dataset
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
