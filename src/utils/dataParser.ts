import Papa from 'papaparse';
import * as XLSX from 'xlsx';
import {
  CanonicalField,
  ColumnMapping,
  DatabaseConnectionConfig,
  SalesRecord,
} from '../types/sales';

export interface ParsedRawDataset {
  fileName: string;
  headers: string[];
  rows: Record<string, unknown>[];
  sheetNames?: string[];
  activeSheet?: string;
  workbook?: XLSX.WorkBook;
}

export interface ValidationResult {
  records: SalesRecord[];
  skippedRows: number;
  warnings: string[];
}

const FIELD_ALIASES: Record<CanonicalField, string[]> = {
  orderId: ['order id', 'order_id', 'orderid', 'invoice', 'invoice no', 'invoiceno', 'id', 'transaction id', 'tx_id'],
  orderDate: ['order date', 'order_date', 'orderdate', 'date', 'transaction date', 'tx_date', 'sale date', 'created_at'],
  productName: ['product name', 'product_name', 'productname', 'product', 'item', 'item name', 'sku name', 'description'],
  category: ['category', 'product category', 'product_category', 'dept', 'department', 'line', 'group'],
  quantity: ['quantity', 'qty', 'units', 'units sold', 'unit_sold', 'count', 'volume'],
  unitPrice: ['unit price', 'unit_price', 'unitprice', 'price', 'rate', 'selling price'],
  revenue: ['revenue', 'sales', 'total', 'amount', 'gross sales', 'total revenue', 'sales amount', 'net sales'],
  profit: ['profit', 'net profit', 'gross profit', 'margin', 'earnings'],
  cost: ['cost', 'cogs', 'unit cost', 'total cost'],
  region: ['region', 'territory', 'country', 'market', 'area', 'zone', 'state', 'location'],
  customerName: ['customer name', 'customer_name', 'customername', 'customer', 'client', 'account', 'buyer'],
  customerSegment: ['customer segment', 'customer_segment', 'segment', 'tier', 'client type', 'channel'],
};

function normalizeHeader(h: string): string {
  return h.trim().toLowerCase().replace(/[_-]+/g, ' ').replace(/\s+/g, ' ');
}

export function inferColumnMapping(headers: string[]): ColumnMapping {
  const mapping: ColumnMapping = {};
  const normalizedHeaders = headers.map((h) => ({ raw: h, norm: normalizeHeader(h) }));

  (Object.keys(FIELD_ALIASES) as CanonicalField[]).forEach((field) => {
    const aliases = FIELD_ALIASES[field];
    // Exact match pass
    let match = normalizedHeaders.find((h) => aliases.includes(h.norm));
    // Partial contains pass
    if (!match) {
      match = normalizedHeaders.find((h) => aliases.some((alias) => h.norm.includes(alias)));
    }
    if (match) {
      mapping[field] = match.raw;
    }
  });

  return mapping;
}

export function parseCsvFile(file: File): Promise<ParsedRawDataset> {
  return new Promise((resolve, reject) => {
    Papa.parse<Record<string, unknown>>(file, {
      header: true,
      skipEmptyLines: true,
      transformHeader: (h) => h.trim(),
      complete: (results) => {
        if (results.errors && results.errors.length > 0 && results.data.length === 0) {
          reject(new Error(`CSV parse error: ${results.errors[0].message}`));
          return;
        }
        const headers = results.meta.fields || (results.data[0] ? Object.keys(results.data[0]) : []);
        if (headers.length === 0 || results.data.length === 0) {
          reject(new Error('The uploaded CSV file contains no recognizable headers or data rows.'));
          return;
        }
        resolve({
          fileName: file.name,
          headers,
          rows: results.data,
        });
      },
      error: (err) => {
        reject(new Error(`Failed to read CSV file: ${err.message}`));
      },
    });
  });
}

export async function parseExcelFile(file: File): Promise<ParsedRawDataset> {
  const buffer = await file.arrayBuffer();
  const workbook = XLSX.read(buffer, { type: 'array', cellDates: true });
  const sheetNames = workbook.SheetNames;
  if (!sheetNames || sheetNames.length === 0) {
    throw new Error('The uploaded Excel workbook contains no sheets.');
  }
  const activeSheet = sheetNames[0];
  return extractExcelSheet(workbook, activeSheet, file.name);
}

export function extractExcelSheet(
  workbook: XLSX.WorkBook,
  sheetName: string,
  fileName: string
): ParsedRawDataset {
  const sheet = workbook.Sheets[sheetName];
  if (!sheet) {
    throw new Error(`Sheet "${sheetName}" was not found in workbook.`);
  }
  const rows = XLSX.utils.sheet_to_json<Record<string, unknown>>(sheet, {
    defval: '',
    raw: true,
  });
  if (rows.length === 0) {
    throw new Error(`Sheet "${sheetName}" is empty.`);
  }
  const headers = Object.keys(rows[0]).map((h) => h.trim());
  return {
    fileName,
    headers,
    rows,
    sheetNames: workbook.SheetNames,
    activeSheet: sheetName,
    workbook,
  };
}

function parseNumber(val: unknown): number | null {
  if (typeof val === 'number') {
    return Number.isFinite(val) ? val : null;
  }
  if (val === null || val === undefined) return null;
  const cleaned = String(val)
    .replace(/[$,\s%€£¥]/g, '')
    .trim();
  if (!cleaned) return null;
  const num = Number(cleaned);
  return Number.isFinite(num) ? num : null;
}

function parseIsoDate(val: unknown): string | null {
  if (val === null || val === undefined || val === '') return null;

  if (val instanceof Date && !Number.isNaN(val.getTime())) {
    const y = val.getFullYear();
    const m = String(val.getMonth() + 1).padStart(2, '0');
    const d = String(val.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
  }

  // Excel serial number (days since 1899-12-30)
  if (typeof val === 'number' && val > 20000 && val < 90000) {
    const parsed = XLSX.SSF.parse_date_code(val);
    if (parsed && parsed.y && parsed.m && parsed.d) {
      return `${parsed.y}-${String(parsed.m).padStart(2, '0')}-${String(parsed.d).padStart(2, '0')}`;
    }
  }

  const str = String(val).trim();
  // YYYY-MM-DD or YYYY/MM/DD
  const isoMatch = str.match(/^(\d{4})[-/](\d{1,2})[-/](\d{1,2})/);
  if (isoMatch) {
    const y = Number(isoMatch[1]);
    const m = Number(isoMatch[2]);
    const d = Number(isoMatch[3]);
    if (m >= 1 && m <= 12 && d >= 1 && d <= 31) {
      return `${y}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
    }
  }

  // MM/DD/YYYY or DD/MM/YYYY fallback
  const slashMatch = str.match(/^(\d{1,2})[-/](\d{1,2})[-/](\d{2,4})/);
  if (slashMatch) {
    const p1 = Number(slashMatch[1]);
    const p2 = Number(slashMatch[2]);
    let y = Number(slashMatch[3]);
    if (y < 100) y += 2000;
    let m = p1;
    let d = p2;
    if (p1 > 12 && p2 <= 12) {
      d = p1;
      m = p2;
    }
    if (m >= 1 && m <= 12 && d >= 1 && d <= 31) {
      return `${y}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
    }
  }

  const nativeDate = new Date(str);
  if (!Number.isNaN(nativeDate.getTime())) {
    const y = nativeDate.getFullYear();
    const m = String(nativeDate.getMonth() + 1).padStart(2, '0');
    const d = String(nativeDate.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
  }

  return null;
}

export function normalizeAndValidateRows(
  rawRows: Record<string, unknown>[],
  mapping: ColumnMapping
): ValidationResult {
  const records: SalesRecord[] = [];
  const warnings: string[] = [];
  let skippedRows = 0;

  let invalidDates = 0;
  let missingFinancials = 0;
  let derivedRevenueCount = 0;
  let derivedProfitCount = 0;

  rawRows.forEach((row, index) => {
    const getVal = (field: CanonicalField) => {
      const col = mapping[field];
      return col ? row[col] : undefined;
    };

    const rawDate = getVal('orderDate');
    const isoDate = parseIsoDate(rawDate);
    if (!isoDate) {
      invalidDates++;
      skippedRows++;
      return;
    }

    const quantityRaw = parseNumber(getVal('quantity'));
    const unitPriceRaw = parseNumber(getVal('unitPrice'));
    const revenueRaw = parseNumber(getVal('revenue'));
    const profitRaw = parseNumber(getVal('profit'));
    const costRaw = parseNumber(getVal('cost'));

    const quantity = quantityRaw !== null && quantityRaw > 0 ? quantityRaw : 1;

    let revenue = revenueRaw;
    if (revenue === null && unitPriceRaw !== null) {
      revenue = Math.round(quantity * unitPriceRaw * 100) / 100;
      derivedRevenueCount++;
    }

    if (revenue === null) {
      missingFinancials++;
      skippedRows++;
      return;
    }

    const unitPrice =
      unitPriceRaw !== null
        ? unitPriceRaw
        : quantity > 0
          ? Math.round((revenue / quantity) * 100) / 100
          : revenue;

    let profit = profitRaw;
    if (profit === null && costRaw !== null) {
      profit = Math.round((revenue - costRaw) * 100) / 100;
      derivedProfitCount++;
    }
    if (profit === null) {
      profit = 0;
    }

    const [yStr, mStr] = isoDate.split('-');
    const year = Number(yStr);
    const month = Number(mStr);
    const monthKey = `${yStr}-${mStr}`;

    const orderIdRaw = getVal('orderId');
    const orderId = orderIdRaw !== undefined && String(orderIdRaw).trim() !== ''
      ? String(orderIdRaw).trim()
      : `ROW-${index + 1}`;

    const productName = String(getVal('productName') ?? '').trim() || 'Unspecified Product';
    const category = String(getVal('category') ?? '').trim() || 'General';
    const region = String(getVal('region') ?? '').trim() || 'Unspecified';
    const customerName = String(getVal('customerName') ?? '').trim() || 'Unspecified Customer';
    const customerSegment = String(getVal('customerSegment') ?? '').trim() || 'Standard';

    records.push({
      orderId,
      orderDate: isoDate,
      year,
      month,
      monthKey,
      productName,
      category,
      quantity,
      unitPrice,
      revenue,
      profit,
      region,
      customerName,
      customerSegment,
    });
  });

  if (invalidDates > 0) {
    warnings.push(`${invalidDates} row(s) skipped due to missing or unparseable Order Date.`);
  }
  if (missingFinancials > 0) {
    warnings.push(`${missingFinancials} row(s) skipped because neither Revenue nor Unit Price could be parsed.`);
  }
  if (derivedRevenueCount > 0) {
    warnings.push(`Calculated Revenue from Quantity × Unit Price for ${derivedRevenueCount} row(s).`);
  }
  if (derivedProfitCount > 0) {
    warnings.push(`Calculated Profit from Revenue − Cost for ${derivedProfitCount} row(s).`);
  }
  if (!mapping.profit && !mapping.cost) {
    warnings.push('No Profit or Cost column mapped; Profit values default to $0.00.');
  }

  return {
    records: records.sort((a, b) => b.orderDate.localeCompare(a.orderDate)),
    skippedRows,
    warnings,
  };
}

function extractByPath(obj: unknown, path: string): unknown {
  if (!path.trim()) return obj;
  const parts = path.trim().split('.');
  let curr: unknown = obj;
  for (const part of parts) {
    if (curr && typeof curr === 'object' && part in (curr as Record<string, unknown>)) {
      curr = (curr as Record<string, unknown>)[part];
    } else {
      return null;
    }
  }
  return curr;
}

export async function fetchFromDatabaseEndpoint(
  config: DatabaseConnectionConfig
): Promise<ParsedRawDataset> {
  if (!config.endpointUrl.trim()) {
    throw new Error('Database endpoint URL is required.');
  }

  let parsedUrl: URL;
  try {
    parsedUrl = new URL(config.endpointUrl.trim());
  } catch {
    throw new Error('Invalid endpoint URL format. Include https:// or http://.');
  }

  const headers: Record<string, string> = {
    Accept: 'application/json',
  };

  if (config.authHeaderName.trim() && config.authHeaderValue.trim()) {
    headers[config.authHeaderName.trim()] = config.authHeaderValue.trim();
  }

  const response = await fetch(parsedUrl.toString(), {
    method: 'GET',
    headers,
  });

  if (!response.ok) {
    throw new Error(`Endpoint returned HTTP ${response.status} ${response.statusText}`);
  }

  const json = await response.json();
  const target = config.dataPath.trim() ? extractByPath(json, config.dataPath) : json;

  if (!Array.isArray(target) || target.length === 0) {
    throw new Error(
      config.dataPath.trim()
        ? `No array of records found at JSON path "${config.dataPath}".`
        : 'Response did not contain a non-empty JSON array of records.'
    );
  }

  const rows = target.filter((item): item is Record<string, unknown> => !!item && typeof item === 'object');
  if (rows.length === 0) {
    throw new Error('Returned records are not valid JSON objects.');
  }

  const headersList = Array.from(
    rows.reduce((set, row) => {
      Object.keys(row).forEach((k) => set.add(k));
      return set;
    }, new Set<string>())
  );

  return {
    fileName: config.name || parsedUrl.hostname,
    headers: headersList,
    rows,
  };
}
