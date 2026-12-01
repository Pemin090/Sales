import { SalesRecord } from '../types/sales';

interface ProductCatalogItem {
  name: string;
  category: string;
  unitPrice: number;
  marginRate: number;
}

const PRODUCT_CATALOG: ProductCatalogItem[] = [
  { name: 'Vantage Core License', category: 'Enterprise Software', unitPrice: 2400, marginRate: 0.72 },
  { name: 'DataSync Pipeline Suite', category: 'Enterprise Software', unitPrice: 1850, marginRate: 0.68 },
  { name: 'Pulse Governance Module', category: 'Enterprise Software', unitPrice: 1450, marginRate: 0.65 },
  { name: 'CloudNode Compute Cluster', category: 'Cloud Infrastructure', unitPrice: 3200, marginRate: 0.44 },
  { name: 'EdgeVault Object Storage', category: 'Cloud Infrastructure', unitPrice: 980, marginRate: 0.52 },
  { name: 'ZeroTrust Mesh Gateway', category: 'Cloud Infrastructure', unitPrice: 1620, marginRate: 0.56 },
  { name: 'Meridian Analytics Pro', category: 'Analytics & BI', unitPrice: 1290, marginRate: 0.76 },
  { name: 'ForecastIQ Predictive Pack', category: 'Analytics & BI', unitPrice: 1950, marginRate: 0.74 },
  { name: 'SQL Warehouse Connector', category: 'Analytics & BI', unitPrice: 640, marginRate: 0.71 },
  { name: 'RackBlade Server X400', category: 'Hardware & Devices', unitPrice: 4100, marginRate: 0.28 },
  { name: 'SmartPOS Terminal K2', category: 'Hardware & Devices', unitPrice: 540, marginRate: 0.34 },
  { name: 'Biometric Access Hub', category: 'Hardware & Devices', unitPrice: 780, marginRate: 0.38 },
  { name: 'Enterprise Migration Retainer', category: 'Professional Services', unitPrice: 3500, marginRate: 0.48 },
  { name: 'Architecture Audit Package', category: 'Professional Services', unitPrice: 2200, marginRate: 0.55 },
  { name: 'Executive BI Workshop', category: 'Professional Services', unitPrice: 1500, marginRate: 0.62 },
];

const REGIONS = [
  { name: 'North America', weight: 0.34 },
  { name: 'Europe', weight: 0.27 },
  { name: 'Asia Pacific', weight: 0.21 },
  { name: 'Latin America', weight: 0.1 },
  { name: 'Middle East & Africa', weight: 0.08 },
];

const CUSTOMERS: { name: string; segment: string; region: string }[] = [
  { name: 'Northstar Logistics', segment: 'Enterprise', region: 'North America' },
  { name: 'Apex Financial Group', segment: 'Enterprise', region: 'North America' },
  { name: 'Cascadia Health Systems', segment: 'Enterprise', region: 'North America' },
  { name: 'Beacon Retail Corp', segment: 'Mid-Market', region: 'North America' },
  { name: 'Redwood Manufacturing', segment: 'Mid-Market', region: 'North America' },
  { name: 'Federal Transit Authority', segment: 'Government', region: 'North America' },
  { name: 'Harborview Medical', segment: 'Small Business', region: 'North America' },
  { name: 'Nordic Grid Energy', segment: 'Enterprise', region: 'Europe' },
  { name: 'Rheinmetall Precision', segment: 'Enterprise', region: 'Europe' },
  { name: 'Thames Clearing Bank', segment: 'Enterprise', region: 'Europe' },
  { name: 'Alpine Mobility AG', segment: 'Mid-Market', region: 'Europe' },
  { name: 'Vanguardia Retail SL', segment: 'Mid-Market', region: 'Europe' },
  { name: 'EuroRail Operations', segment: 'Government', region: 'Europe' },
  { name: 'Boreal Timber Co.', segment: 'Small Business', region: 'Europe' },
  { name: 'Pacific Rim Semiconductors', segment: 'Enterprise', region: 'Asia Pacific' },
  { name: 'Kuroda Industrial', segment: 'Enterprise', region: 'Asia Pacific' },
  { name: 'Southern Cross Telecom', segment: 'Enterprise', region: 'Asia Pacific' },
  { name: 'Marina Bay Fintech', segment: 'Mid-Market', region: 'Asia Pacific' },
  { name: 'Kyoto Precision Labs', segment: 'Mid-Market', region: 'Asia Pacific' },
  { name: 'Metro Civil Works SG', segment: 'Government', region: 'Asia Pacific' },
  { name: 'Tasman Freight Ltd', segment: 'Small Business', region: 'Asia Pacific' },
  { name: 'Andes Mining Holdings', segment: 'Enterprise', region: 'Latin America' },
  { name: 'Bandeira Agro Tech', segment: 'Mid-Market', region: 'Latin America' },
  { name: 'Solari Energy Brasil', segment: 'Mid-Market', region: 'Latin America' },
  { name: 'Mercosur Trade Hub', segment: 'Small Business', region: 'Latin America' },
  { name: 'Gulf Maritime Ports', segment: 'Enterprise', region: 'Middle East & Africa' },
  { name: 'Sahara Solar Grid', segment: 'Government', region: 'Middle East & Africa' },
  { name: 'Crescent Capital Partners', segment: 'Mid-Market', region: 'Middle East & Africa' },
  { name: 'Cape Town BioLabs', segment: 'Small Business', region: 'Middle East & Africa' },
];

// Deterministic PRNG for consistent sample data across reloads
function createSeededRandom(seed: number) {
  let state = seed >>> 0;
  return () => {
    state = (1664525 * state + 1013904223) >>> 0;
    return state / 4294967296;
  };
}

export function generateSampleSalesData(): SalesRecord[] {
  const rand = createSeededRandom(20261130);
  const records: SalesRecord[] = [];

  // Generate 23 months from Jan 2025 through Nov 2026
  const startYear = 2025;
  const startMonth = 1;
  const totalMonths = 23;

  let orderCounter = 10401;

  for (let mOffset = 0; mOffset < totalMonths; mOffset++) {
    const year = startYear + Math.floor((startMonth - 1 + mOffset) / 12);
    const month = ((startMonth - 1 + mOffset) % 12) + 1;
    const monthKey = `${year}-${String(month).padStart(2, '0')}`;

    // Seasonal demand curve: Q4 peak, gradual year-over-year expansion
    const yoyFactor = year === 2026 ? 1.24 : 1.0;
    const seasonalBump = month === 11 || month === 12 ? 1.35 : month === 3 || month === 6 || month === 9 ? 1.15 : 0.95;
    const txCount = Math.round((12 + rand() * 5) * yoyFactor * seasonalBump);

    const daysInMonth = new Date(year, month, 0).getDate();

    for (let i = 0; i < txCount; i++) {
      const day = Math.max(1, Math.min(daysInMonth, Math.floor(rand() * daysInMonth) + 1));
      const orderDate = `${monthKey}-${String(day).padStart(2, '0')}`;

      // Pick region weighted
      const rRoll = rand();
      let acc = 0;
      let chosenRegion = REGIONS[0].name;
      for (const r of REGIONS) {
        acc += r.weight;
        if (rRoll <= acc) {
          chosenRegion = r.name;
          break;
        }
      }

      const regionalCustomers = CUSTOMERS.filter((c) => c.region === chosenRegion);
      const customer = regionalCustomers[Math.floor(rand() * regionalCustomers.length)] || CUSTOMERS[0];

      // Segment influences quantity & product tier
      const product = PRODUCT_CATALOG[Math.floor(rand() * PRODUCT_CATALOG.length)];
      const segMultiplier =
        customer.segment === 'Enterprise'
          ? 2.2
          : customer.segment === 'Government'
            ? 1.8
            : customer.segment === 'Mid-Market'
              ? 1.3
              : 0.9;

      const baseQty = Math.floor(1 + rand() * 5 * segMultiplier);
      const quantity = Math.max(1, baseQty);

      // Slight discount variance +/- 8%
      const discountFactor = 0.92 + rand() * 0.14;
      const unitPrice = Math.round(product.unitPrice * discountFactor * 100) / 100;
      const revenue = Math.round(quantity * unitPrice * 100) / 100;

      // Margin variance +/- 5%
      const marginNoise = (rand() - 0.5) * 0.1;
      const effectiveMargin = Math.max(0.14, Math.min(0.84, product.marginRate + marginNoise));
      const profit = Math.round(revenue * effectiveMargin * 100) / 100;

      records.push({
        orderId: `ORD-${orderCounter++}`,
        orderDate,
        year,
        month,
        monthKey,
        productName: product.name,
        category: product.category,
        quantity,
        unitPrice,
        revenue,
        profit,
        region: chosenRegion,
        customerName: customer.name,
        customerSegment: customer.segment,
      });
    }
  }

  // Sort newest first by default
  return records.sort((a, b) => b.orderDate.localeCompare(a.orderDate));
}
