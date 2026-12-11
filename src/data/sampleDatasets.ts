import { DatasetRecord, RawRow } from '../types/dataset';

// Deterministic PRNG so the built-in datasets are reproducible and stable
function createRng(seed: number) {
  let state = seed >>> 0;
  return () => {
    state = (1664525 * state + 1013904223) >>> 0;
    return state / 4294967296;
  };
}

function buildRetailCustomersDataset(): DatasetRecord {
  const rand = createRng(42026);
  const headers = [
    'customer_id',
    'annual_income',
    'purchase_amount',
    'region_segment',
    'age',
    'tenure_months',
    'orders_count',
    'avg_order_value',
    'discount_sensitivity',
    'loyalty_tier',
    'acquisition_channel',
    'email_opt_in',
    'support_tickets',
    'return_rate',
    'web_sessions_30d',
    'cart_abandon_rate',
    'preferred_category',
    'payment_method',
  ];

  const regions = ['North America', 'Western Europe', 'APAC Metro', 'Nordics', 'DACH', 'LATAM'];
  const tiers = ['Platinum', 'Gold', 'Silver', 'Bronze'];
  const channels = ['Organic Search', 'Paid Social', 'Referral', 'Direct', 'Email Campaign'];
  const categories = ['Electronics', 'Apparel', 'Home & Living', 'Wellness', 'Accessories'];
  const payments = ['Credit Card', 'Digital Wallet', 'ACH Transfer', 'BNPL'];

  const sampleSize = 624; // 624 * 200.08 -> 124,850 reported warehouse rows (exact Stitch figure)
  const rows: RawRow[] = [];

  for (let i = 0; i < sampleSize; i++) {
    // Reintroduce ~0.5% exact duplicate rows (3 rows out of 624)
    if (i === 180 || i === 360 || i === 540) {
      rows.push({ ...rows[i - 12] });
      continue;
    }

    const age = Math.round(21 + rand() * 44);
    const latentNoise = (rand() - 0.5) * 28000;
    const annualIncome = Math.round(
      Math.max(24000, 26000 + (age - 20) * 1850 + latentNoise)
    );
    const tenureMonths = Math.round(2 + rand() * 70);
    const ordersCount = Math.max(1, Math.round(2 + (annualIncome / 28000) * 4 + rand() * 11));
    const avgOrderValue = Number(
      Math.max(28, 42 + (annualIncome / 1000) * 1.15 + rand() * 65).toFixed(2)
    );
    const purchaseAmount = Number((ordersCount * avgOrderValue).toFixed(2));
    const region = regions[Math.floor(rand() * regions.length)];
    const discountSensitivity = Number(Math.max(0.05, Math.min(0.95, 0.72 - annualIncome / 220000 + rand() * 0.25)).toFixed(2));
    const loyaltyTier =
      purchaseAmount > 2600 ? tiers[0] : purchaseAmount > 1500 ? tiers[1] : purchaseAmount > 750 ? tiers[2] : tiers[3];
    const channel = channels[Math.floor(rand() * channels.length)];
    const emailOptIn = rand() > 0.28 ? 'Yes' : 'No';
    const supportTickets = Math.floor(rand() * 5);
    const returnRate = Number((rand() * 0.14).toFixed(3));
    const webSessions = Math.round(3 + ordersCount * 1.6 + rand() * 14);
    const cartAbandon = i % 44 === 1 ? null : Number((0.18 + discountSensitivity * 0.32 + rand() * 0.15).toFixed(2));
    const prefCat = categories[Math.floor(rand() * categories.length)];
    const payment = payments[Math.floor(rand() * payments.length)];

    // Match Stitch missing distribution (~1.4% on annual_income, ~0.2% on purchase_amount, and a few across other cols totaling ~2.1%)
    const missingIncome = i % 70 === 12; // ~1.4%
    const missingPurchase = i === 105 || i === 412; // ~0.3%
    const missingTenure = i % 11 === 4; // ~9%
    const missingReturn = i % 9 === 3; // ~11%
    const missingDiscount = i % 12 === 7; // ~8%
    const missingChannel = i % 19 === 2; // ~5%

    rows.push({
      customer_id: 100400 + i,
      annual_income: missingIncome ? null : annualIncome,
      purchase_amount: missingPurchase ? null : purchaseAmount,
      region_segment: region,
      age,
      tenure_months: missingTenure ? null : tenureMonths,
      orders_count: ordersCount,
      avg_order_value: avgOrderValue,
      discount_sensitivity: missingDiscount ? null : discountSensitivity,
      loyalty_tier: loyaltyTier,
      acquisition_channel: missingChannel ? null : channel,
      email_opt_in: emailOptIn,
      support_tickets: supportTickets,
      return_rate: missingReturn ? null : returnRate,
      web_sessions_30d: webSessions,
      cart_abandon_rate: cartAbandon,
      preferred_category: prefCat,
      payment_method: payment,
    });
  }

  return {
    id: 'preset-retail-q4',
    name: 'retail_customers_q4.csv',
    format: 'UTF-8 CSV',
    uploadedAt: '2026-12-11T00:08:00Z',
    lastProfiledLabel: '2 mins ago',
    isPreset: true,
    scaleFactor: 124850 / sampleSize,
    reportedMemoryMb: 18.4,
    reportedDeltaRows: '+12.5% vs prior',
    reportedMemoryDelta: '-4.2% optimized',
    headers,
    rows,
  };
}

function buildSaasMetricsDataset(): DatasetRecord {
  const rand = createRng(91823);
  const headers = [
    'account_id',
    'monthly_recurring_rev',
    'active_seats',
    'seat_utilization_pct',
    'nps_score',
    'api_calls_30d',
    'plan_tier',
    'industry_vertical',
    'contract_months',
    'churn_risk_score',
  ];

  const plans = ['Enterprise', 'Growth', 'Scale', 'Starter'];
  const verticals = ['FinTech', 'Healthcare', 'E-Commerce', 'Logistics', 'Developer Tools'];
  const rows: RawRow[] = [];

  for (let i = 0; i < 420; i++) {
    if (i === 110 || i === 290) {
      rows.push({ ...rows[i - 5] });
      continue;
    }
    const planIdx = Math.floor(rand() * plans.length);
    const plan = plans[planIdx];
    const seats = Math.round((4 - planIdx) * 28 + 6 + rand() * 55);
    const util = Number((0.42 + rand() * 0.55).toFixed(2));
    const mrr = Math.round(seats * (42 + (4 - planIdx) * 18) + rand() * 450);
    const apiCalls = Math.round(seats * util * 1450 + rand() * 8000);
    const nps = Math.min(100, Math.max(10, Math.round(45 + util * 42 + (rand() - 0.4) * 20)));
    const contractMonths = [12, 24, 36][Math.floor(rand() * 3)];
    const churnRisk = Number(Math.max(0.02, Math.min(0.95, 0.85 - util * 0.65 - nps / 240 + rand() * 0.14)).toFixed(2));

    rows.push({
      account_id: 5000 + i,
      monthly_recurring_rev: mrr,
      active_seats: seats,
      seat_utilization_pct: i % 24 === 0 ? null : Number((util * 100).toFixed(1)),
      nps_score: i % 19 === 0 ? null : nps,
      api_calls_30d: apiCalls,
      plan_tier: plan,
      industry_vertical: verticals[Math.floor(rand() * verticals.length)],
      contract_months: contractMonths,
      churn_risk_score: churnRisk,
    });
  }

  return {
    id: 'preset-saas-metrics',
    name: 'saas_subscription_metrics.csv',
    format: 'UTF-8 CSV',
    uploadedAt: '2026-12-10T18:20:00Z',
    lastProfiledLabel: '14 mins ago',
    isPreset: true,
    scaleFactor: 100,
    reportedMemoryMb: 6.8,
    reportedDeltaRows: '+8.4% vs prior',
    reportedMemoryDelta: '-2.1% optimized',
    headers,
    rows,
  };
}

function buildSupplyChainDataset(): DatasetRecord {
  const rand = createRng(77412);
  const headers = [
    'shipment_id',
    'distance_km',
    'weight_kg',
    'freight_cost_usd',
    'transit_hours',
    'carrier_name',
    'origin_hub',
    'sla_met',
    'temperature_c',
  ];

  const carriers = ['ApexFreight', 'NordicLine', 'PacificCargo', 'EuroTrans'];
  const hubs = ['Rotterdam', 'Singapore', 'Chicago', 'Los Angeles', 'Hamburg'];
  const rows: RawRow[] = [];

  for (let i = 0; i < 360; i++) {
    const distance = Math.round(140 + rand() * 3200);
    const weight = Number((45 + rand() * 1850).toFixed(1));
    const cost = Number((85 + distance * 0.42 + weight * 0.28 + rand() * 120).toFixed(2));
    const transit = Number((6 + distance / 58 + rand() * 14).toFixed(1));
    const slaMet = transit < 62 ? 'Yes' : 'No';
    const temp = Number((4 + rand() * 18).toFixed(1));

    rows.push({
      shipment_id: 880100 + i,
      distance_km: distance,
      weight_kg: i % 28 === 0 ? null : weight,
      freight_cost_usd: cost,
      transit_hours: transit,
      carrier_name: carriers[Math.floor(rand() * carriers.length)],
      origin_hub: hubs[Math.floor(rand() * hubs.length)],
      sla_met: slaMet,
      temperature_c: i % 22 === 0 ? null : temp,
    });
  }

  return {
    id: 'preset-supply-chain',
    name: 'supply_chain_shipments.csv',
    format: 'UTF-8 CSV',
    uploadedAt: '2026-12-09T11:45:00Z',
    lastProfiledLabel: '1 hr ago',
    isPreset: true,
    scaleFactor: 125,
    reportedMemoryMb: 5.2,
    reportedDeltaRows: '+5.1% vs prior',
    reportedMemoryDelta: '-1.8% optimized',
    headers,
    rows,
  };
}

export function getInitialDatasets(): DatasetRecord[] {
  return [
    buildRetailCustomersDataset(),
    buildSaasMetricsDataset(),
    buildSupplyChainDataset(),
  ];
}
