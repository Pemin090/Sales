import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import Papa from 'papaparse';
import * as XLSX from 'xlsx';
import {
  CustomerMetric,
  FilterState,
  KpiMetrics,
  ProductMetric,
  RegionalMetric,
  SalesRecord,
} from '../types/sales';
import {
  formatCurrency,
  formatNumber,
  formatPercent,
  formatWholeCurrency,
} from './analyticsEngine';

function triggerDownload(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export function exportToCsv(records: SalesRecord[], filenamePrefix = 'sales_report') {
  const exportRows = records.map((r) => ({
    'Order ID': r.orderId,
    'Order Date': r.orderDate,
    'Product Name': r.productName,
    Category: r.category,
    Quantity: r.quantity,
    'Unit Price': r.unitPrice.toFixed(2),
    Revenue: r.revenue.toFixed(2),
    Profit: r.profit.toFixed(2),
    Region: r.region,
    'Customer Name': r.customerName,
    'Customer Segment': r.customerSegment,
  }));

  const csv = Papa.unparse(exportRows);
  const blob = new Blob(['\uFEFF' + csv], { type: 'text/csv;charset=utf-8;' });
  const stamp = new Date().toISOString().slice(0, 10);
  triggerDownload(blob, `${filenamePrefix}_${stamp}.csv`);
}

export function exportToExcel(
  records: SalesRecord[],
  kpis: KpiMetrics,
  topProducts: ProductMetric[],
  regionalAnalysis: RegionalMetric[],
  filenamePrefix = 'sales_analytics_report'
) {
  const workbook = XLSX.utils.book_new();

  // 1. KPI Summary Sheet
  const kpiSheetRows = [
    { Metric: 'Total Sales (Units)', Value: kpis.totalSales },
    { Metric: 'Total Revenue (USD)', Value: Number(kpis.totalRevenue.toFixed(2)) },
    { Metric: 'Total Orders', Value: kpis.totalOrders },
    { Metric: 'Total Profit (USD)', Value: Number(kpis.totalProfit.toFixed(2)) },
    { Metric: 'Average Order Value (USD)', Value: Number(kpis.aov.toFixed(2)) },
    { Metric: 'Total Customers', Value: kpis.totalCustomers },
    { Metric: 'Profit Margin (%)', Value: Number(kpis.profitMargin.toFixed(2)) },
  ];
  const kpiSheet = XLSX.utils.json_to_sheet(kpiSheetRows);
  XLSX.utils.book_append_sheet(workbook, kpiSheet, 'KPI Summary');

  // 2. Top Products Sheet
  const prodRows = topProducts.map((p, idx) => ({
    Rank: idx + 1,
    'Product Name': p.productName,
    Category: p.category,
    'Units Sold': p.units,
    Orders: p.orders,
    Revenue: Number(p.revenue.toFixed(2)),
    Profit: Number(p.profit.toFixed(2)),
    'Margin (%)': Number(p.marginPct.toFixed(2)),
  }));
  const prodSheet = XLSX.utils.json_to_sheet(prodRows);
  XLSX.utils.book_append_sheet(workbook, prodSheet, 'Top Products');

  // 3. Regional Breakdown Sheet
  const regRows = regionalAnalysis.map((reg) => ({
    Region: reg.region,
    Orders: reg.orders,
    'Units Sold': reg.units,
    Revenue: Number(reg.revenue.toFixed(2)),
    Profit: Number(reg.profit.toFixed(2)),
    'Revenue Share (%)': Number(reg.sharePct.toFixed(2)),
    'Profit Margin (%)': Number(reg.marginPct.toFixed(2)),
  }));
  const regSheet = XLSX.utils.json_to_sheet(regRows);
  XLSX.utils.book_append_sheet(workbook, regSheet, 'Regional Analysis');

  // 4. Transactions Sheet
  const txRows = records.map((r) => ({
    'Order ID': r.orderId,
    'Order Date': r.orderDate,
    'Product Name': r.productName,
    Category: r.category,
    Quantity: r.quantity,
    'Unit Price': Number(r.unitPrice.toFixed(2)),
    Revenue: Number(r.revenue.toFixed(2)),
    Profit: Number(r.profit.toFixed(2)),
    Region: r.region,
    'Customer Name': r.customerName,
    'Customer Segment': r.customerSegment,
  }));
  const txSheet = XLSX.utils.json_to_sheet(txRows);
  XLSX.utils.book_append_sheet(workbook, txSheet, 'Transactions');

  const stamp = new Date().toISOString().slice(0, 10);
  XLSX.writeFile(workbook, `${filenamePrefix}_${stamp}.xlsx`);
}

export function downloadSampleTemplate(format: 'csv' | 'xlsx', sampleRecords: SalesRecord[]) {
  const subset = sampleRecords.slice(0, 50);
  if (format === 'csv') {
    exportToCsv(subset, 'sample_sales_template');
  } else {
    const workbook = XLSX.utils.book_new();
    const rows = subset.map((r) => ({
      'Order ID': r.orderId,
      'Order Date': r.orderDate,
      'Product Name': r.productName,
      Category: r.category,
      Quantity: r.quantity,
      'Unit Price': r.unitPrice,
      Revenue: r.revenue,
      Profit: r.profit,
      Region: r.region,
      'Customer Name': r.customerName,
      'Customer Segment': r.customerSegment,
    }));
    const sheet = XLSX.utils.json_to_sheet(rows);
    XLSX.utils.book_append_sheet(workbook, sheet, 'SalesData');
    XLSX.writeFile(workbook, 'sample_sales_template.xlsx');
  }
}

export interface PdfReportInput {
  datasetName: string;
  filters: FilterState;
  kpis: KpiMetrics;
  topRevenueProducts: ProductMetric[];
  regionalAnalysis: RegionalMetric[];
  topCustomers: CustomerMetric[];
  records: SalesRecord[];
  chartImages: { title: string; dataUrl: string }[];
}

export function exportDashboardPdf(input: PdfReportInput) {
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();

  // Header Banner
  doc.setFillColor(10, 25, 47);
  doc.rect(0, 0, pageWidth, 28, 'F');
  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(16);
  doc.text('Vantage BI — Sales & Revenue Executive Report', 14, 13);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  doc.setTextColor(203, 213, 225);
  const generatedStr = `Dataset: ${input.datasetName}  |  Generated: ${new Date().toLocaleString()}`;
  doc.text(generatedStr, 14, 21);

  // Active filters line
  const activeFilterParts: string[] = [];
  if (input.filters.startDate || input.filters.endDate) {
    activeFilterParts.push(`Dates: ${input.filters.startDate || 'Start'} to ${input.filters.endDate || 'End'}`);
  }
  if (input.filters.year !== 'all') activeFilterParts.push(`Year: ${input.filters.year}`);
  if (input.filters.month !== 'all') activeFilterParts.push(`Month: ${input.filters.month}`);
  if (input.filters.category !== 'all') activeFilterParts.push(`Category: ${input.filters.category}`);
  if (input.filters.region !== 'all') activeFilterParts.push(`Region: ${input.filters.region}`);
  if (input.filters.customerSegment !== 'all') activeFilterParts.push(`Segment: ${input.filters.customerSegment}`);
  if (input.filters.productName !== 'all') activeFilterParts.push(`Product: ${input.filters.productName}`);

  doc.setTextColor(71, 85, 105);
  doc.setFontSize(8.5);
  const filterText =
    activeFilterParts.length > 0
      ? `Active Filters: ${activeFilterParts.join(' · ')}`
      : `Scope: All Filtered Records (${formatNumber(input.records.length)} transactions)`;
  doc.text(filterText, 14, 35, { maxWidth: pageWidth - 28 });

  // KPI Summary Table
  doc.setTextColor(15, 23, 42);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.text('Key Performance Indicators', 14, 43);

  autoTable(doc, {
    startY: 46,
    head: [['Metric', 'Value', 'Metric', 'Value']],
    body: [
      ['Total Revenue', formatWholeCurrency(input.kpis.totalRevenue), 'Total Profit', formatWholeCurrency(input.kpis.totalProfit)],
      ['Total Sales (Units)', formatNumber(input.kpis.totalSales), 'Profit Margin', formatPercent(input.kpis.profitMargin)],
      ['Total Orders', formatNumber(input.kpis.totalOrders), 'Average Order Value', formatCurrency(input.kpis.aov)],
      ['Total Customers', formatNumber(input.kpis.totalCustomers), 'Records Included', formatNumber(input.records.length)],
    ],
    theme: 'grid',
    headStyles: { fillColor: [15, 41, 66], textColor: 255, fontSize: 9 },
    bodyStyles: { fontSize: 9, textColor: [15, 23, 42] },
    columnStyles: {
      1: { halign: 'right', fontStyle: 'bold' },
      3: { halign: 'right', fontStyle: 'bold' },
    },
    margin: { left: 14, right: 14 },
  });

  // Embed Chart Snapshots if present
  let cursorY = (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 10;

  if (input.chartImages.length > 0) {
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(11);
    doc.setTextColor(15, 23, 42);
    doc.text('Visual Analytics Overview', 14, cursorY);
    cursorY += 5;

    const colWidth = (pageWidth - 34) / 2;
    const imgHeight = 48;

    for (let i = 0; i < input.chartImages.length; i += 2) {
      if (cursorY + imgHeight + 12 > pageHeight - 16) {
        doc.addPage();
        cursorY = 18;
      }

      const leftChart = input.chartImages[i];
      const rightChart = input.chartImages[i + 1];

      doc.setFont('helvetica', 'bold');
      doc.setFontSize(8.5);
      doc.setTextColor(30, 41, 59);
      doc.text(leftChart.title, 14, cursorY);
      doc.addImage(leftChart.dataUrl, 'PNG', 14, cursorY + 2, colWidth, imgHeight);

      if (rightChart) {
        doc.text(rightChart.title, 14 + colWidth + 6, cursorY);
        doc.addImage(rightChart.dataUrl, 'PNG', 14 + colWidth + 6, cursorY + 2, colWidth, imgHeight);
      }

      cursorY += imgHeight + 10;
    }
  }

  // Regional & Top Products Breakdown
  if (cursorY + 55 > pageHeight - 16) {
    doc.addPage();
    cursorY = 18;
  }

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.setTextColor(15, 23, 42);
  doc.text('Top 10 Revenue-Generating Products', 14, cursorY);

  autoTable(doc, {
    startY: cursorY + 3,
    head: [['#', 'Product Name', 'Category', 'Units', 'Revenue', 'Profit', 'Margin']],
    body: input.topRevenueProducts.map((p, idx) => [
      String(idx + 1),
      p.productName,
      p.category,
      formatNumber(p.units),
      formatWholeCurrency(p.revenue),
      formatWholeCurrency(p.profit),
      formatPercent(p.marginPct),
    ]),
    theme: 'striped',
    headStyles: { fillColor: [15, 41, 66], textColor: 255, fontSize: 8.5 },
    bodyStyles: { fontSize: 8 },
    columnStyles: {
      0: { halign: 'center', cellWidth: 10 },
      3: { halign: 'right' },
      4: { halign: 'right' },
      5: { halign: 'right' },
      6: { halign: 'right' },
    },
    margin: { left: 14, right: 14 },
  });

  cursorY = (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 10;
  if (cursorY + 45 > pageHeight - 16) {
    doc.addPage();
    cursorY = 18;
  }

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.text('Regional Sales Analysis', 14, cursorY);

  autoTable(doc, {
    startY: cursorY + 3,
    head: [['Region', 'Orders', 'Units Sold', 'Revenue', 'Profit', 'Share', 'Margin']],
    body: input.regionalAnalysis.map((r) => [
      r.region,
      formatNumber(r.orders),
      formatNumber(r.units),
      formatWholeCurrency(r.revenue),
      formatWholeCurrency(r.profit),
      formatPercent(r.sharePct),
      formatPercent(r.marginPct),
    ]),
    theme: 'striped',
    headStyles: { fillColor: [15, 41, 66], textColor: 255, fontSize: 8.5 },
    bodyStyles: { fontSize: 8 },
    columnStyles: {
      1: { halign: 'right' },
      2: { halign: 'right' },
      3: { halign: 'right' },
      4: { halign: 'right' },
      5: { halign: 'right' },
      6: { halign: 'right' },
    },
    margin: { left: 14, right: 14 },
  });

  // Top Customers
  cursorY = (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 10;
  if (cursorY + 45 > pageHeight - 16) {
    doc.addPage();
    cursorY = 18;
  }

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.text('Most Valuable Customers', 14, cursorY);

  autoTable(doc, {
    startY: cursorY + 3,
    head: [['Customer Name', 'Segment', 'Region', 'Orders', 'Revenue', 'Profit']],
    body: input.topCustomers.slice(0, 10).map((c) => [
      c.customerName,
      c.customerSegment,
      c.region,
      formatNumber(c.orders),
      formatWholeCurrency(c.revenue),
      formatWholeCurrency(c.profit),
    ]),
    theme: 'striped',
    headStyles: { fillColor: [15, 41, 66], textColor: 255, fontSize: 8.5 },
    bodyStyles: { fontSize: 8 },
    columnStyles: {
      3: { halign: 'right' },
      4: { halign: 'right' },
      5: { halign: 'right' },
    },
    margin: { left: 14, right: 14 },
  });

  // Sample of Filtered Transactions
  doc.addPage();
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.text('Sales Transactions Ledger (Latest 40 Matching Records)', 14, 18);

  autoTable(doc, {
    startY: 22,
    head: [['Order ID', 'Date', 'Product', 'Qty', 'Revenue', 'Profit', 'Region', 'Customer']],
    body: input.records.slice(0, 40).map((r) => [
      r.orderId,
      r.orderDate,
      r.productName,
      formatNumber(r.quantity),
      formatCurrency(r.revenue),
      formatCurrency(r.profit),
      r.region,
      r.customerName,
    ]),
    theme: 'grid',
    headStyles: { fillColor: [15, 41, 66], textColor: 255, fontSize: 7.5 },
    bodyStyles: { fontSize: 7.5 },
    columnStyles: {
      3: { halign: 'right' },
      4: { halign: 'right' },
      5: { halign: 'right' },
    },
    margin: { left: 14, right: 14 },
  });

  const stamp = new Date().toISOString().slice(0, 10);
  doc.save(`VantageBI_Sales_Report_${stamp}.pdf`);
}
