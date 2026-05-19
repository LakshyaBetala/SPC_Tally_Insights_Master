// SPC Dashboard — Data Module
// Real Supreme Petro Chemicals data — 250+ products, 33 suppliers, 18 industries
// Tally Connect Integration Architecture documented below

const DATA = (() => {

  // ─── TALLY CONNECT ARCHITECTURE ───
  // In production, data flows: Tally Prime → Tally Connect (HTTP/XML) → Node.js Middleware → Dashboard
  // Tally exposes data via HTTP on port 9000 using XML requests
  // Ledger data, voucher data, stock data all pulled via TDL (Tally Definition Language)
  // This module simulates that pipeline with realistic static data
  
  const tallyConfig = {
    host: '127.0.0.1',
    port: 9000,
    company: 'Supreme Petro Chemicals',
    lastSync: new Date(Date.now() - 120000), // 2 min ago
    syncInterval: 300000, // 5 min
    status: 'connected'
  };

  // ─── FORMATTERS ───
  const fmt = {
    inr(num) {
      if (Math.abs(num) >= 10000000) return '₹' + (num / 10000000).toFixed(2) + ' Cr';
      if (Math.abs(num) >= 100000) return '₹' + (num / 100000).toFixed(2) + ' L';
      return '₹' + num.toLocaleString('en-IN');
    },
    num: n => n.toLocaleString('en-IN'),
    pct(n) { return (n >= 0 ? '+' : '') + n.toFixed(1) + '%'; }
  };

  const months = ['Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec', 'Jan', 'Feb', 'Mar'];

  // ─── COMPANY PROFILE ───
  const company = {
    name: 'Supreme Petro Chemicals',
    tagline: 'Importers & Dealers in Solvents, Chemicals and Acids',
    founded: 1997,
    years: 29,
    hq: 'Chennai – 600003',
    address: 'No. 145, 1st Floor, Raja Muthiah Road, Periyamet',
    certifications: ['ISO 9001:2015', 'Drug License', 'FSSAI'],
    annualRevenue: '₹100 Cr',
    productCount: 250,
    supplierCount: 33,
    industryCount: 18,
    categories: ['Acids', 'Alcohols & Ethers', 'Aromatic Solvents', 'Glycols', 'Plasticizers & Chlorinated', 'Chemical Powders', 'Other Chemicals'],
    sisterConcern: 'Super Petro Chemicals'
  };

  // ─── OVERVIEW DASHBOARD ───
  // Tally Source: Trial Balance + Sales Register + Stock Summary + Outstanding Reports
  const overview = {
    kpis: [
      { label: 'Revenue YTD', value: '₹86.4 Cr', trend: +14.2, insight: 'Solvents & Glycols driving 62% of growth', sparkline: [6.2,6.8,7.1,7.4,7.0,7.6,7.2,7.8,7.3,7.5,7.1,7.4] },
      { label: 'Active Orders', value: '147', trend: +11.4, insight: '28 dispatched today · 12 pending price approval', sparkline: [108,112,118,124,126,130,128,134,136,140,142,147] },
      { label: 'Stock Value', value: '₹12.8 Cr', trend: -3.1, insight: 'Lean stocking — 8 SKUs below reorder point', sparkline: [14.2,13.8,13.6,13.4,13.2,13.0,12.9,13.1,13.0,12.9,12.8,12.8] },
      { label: 'Net Payables', value: '₹7.6 Cr', trend: +4.8, insight: '₹1.2 Cr due in 7 days · 5 MSME vendors', sparkline: [6.8,6.5,6.7,7.0,6.9,7.1,7.0,7.2,7.1,7.3,7.4,7.6] }
    ],
    revenueTrend: {
      labels: months,
      data: [6.2, 6.8, 7.1, 7.4, 7.0, 7.6, 7.2, 7.8, 7.3, 7.5, 7.1, 7.4]
    },
    orderPipeline: {
      labels: ['Open', 'Confirmed', 'Dispatched', 'Delivered'],
      data: [22, 12, 38, 75],
      colors: ['#60a5fa', '#fbbf24', '#c084fc', '#34d399']
    },
    alerts: [
      { severity: 'critical', text: 'Caustic Soda Lye stock at 4.8 MT — below safety level (10 MT)', module: 'Inventory' },
      { severity: 'critical', text: '₹1.2 Cr payables due within 7 days — 3 MSME vendors at risk', module: 'Procurement' },
      { severity: 'warning', text: 'MEG price up 12% MoM from Reliance — review procurement cost', module: 'Procurement' },
      { severity: 'warning', text: '4 orders delayed beyond 48hr SLA — Coimbatore logistics', module: 'Orders' },
      { severity: 'info', text: 'New customer: TVS Industrial, Hosur — ₹18L first order placed', module: 'Sales' },
      { severity: 'info', text: 'Dow Chemical quarterly rebate ₹4.2L credited', module: 'Procurement' }
    ]
  };

  // ─── SALES DASHBOARD ───
  // Tally Source: Sales Register + Outstanding Report + Party Ledgers
  const sales = {
    kpis: [
      { label: 'Revenue YTD', value: '₹86.4 Cr', trend: +14.2, insight: 'Tracking ₹4.6 Cr above annual target', sparkline: [6.2,6.8,7.1,7.4,7.0,7.6,7.2,7.8,7.3,7.5,7.1,7.4] },
      { label: 'Avg Invoice Value', value: '₹5.88 L', trend: +6.3, insight: 'Bulk Aromatic Solvent orders lifting average', sparkline: [4.9,5.0,5.2,5.3,5.2,5.4,5.5,5.6,5.5,5.7,5.8,5.88] },
      { label: 'Active Customers', value: '218', trend: +22.5, insight: '38 new this FY · 12 via referral, 8 from IndChem Expo', sparkline: [142,148,155,162,168,175,180,188,194,202,210,218] },
      { label: 'Retention Rate', value: '93.4%', trend: +3.2, insight: 'Best since 2022 · 6 at-risk accounts flagged', sparkline: [87,88,88.5,89,89.5,90,90.5,91,91.5,92,92.8,93.4] }
    ],
    revenueTrend: {
      labels: months,
      actual: [6.2, 6.8, 7.1, 7.4, 7.0, 7.6, 7.2, 7.8, 7.3, 7.5, 7.1, 7.4],
      target: [6.5, 6.5, 6.8, 6.8, 7.0, 7.0, 7.2, 7.2, 7.4, 7.4, 7.5, 7.5]
    },
    topProducts: {
      labels: ['Caustic Soda Lye', 'Mono Ethylene Glycol', 'Toluene', 'Sulphuric Acid', 'Methanol (MeOH)', 'Isopropyl Alcohol', 'Acetone', 'Di Octyl Phthalate', 'Hydrochloric Acid', 'Propylene Glycol'],
      data: [14.2, 11.8, 9.6, 8.4, 7.2, 6.8, 5.4, 4.8, 4.2, 3.6]
    },
    regions: [
      { name: 'Chennai', revenue: '₹31.2 Cr', share: 36, trend: +16.4 },
      { name: 'Coimbatore', revenue: '₹14.4 Cr', share: 17, trend: +9.8 },
      { name: 'Bangalore', revenue: '₹12.6 Cr', share: 15, trend: +28.4 },
      { name: 'Hyderabad', revenue: '₹10.8 Cr', share: 12, trend: +8.2 },
      { name: 'Madurai', revenue: '₹6.4 Cr', share: 7, trend: +12.1 },
      { name: 'Others', revenue: '₹11.0 Cr', share: 13, trend: +18.6 }
    ],
    receivables: {
      buckets: ['0–30 days', '31–60 days', '61–90 days', '90+ days'],
      amounts: [8.4, 4.2, 1.7, 0.84],
      counts: [142, 58, 22, 9],
      next7Days: '₹3.6 Cr'
    }
  };

  // ─── ORDERS DASHBOARD ───
  // Tally Source: Sales Vouchers + Delivery Notes + Receipt Notes
  const orders = {
    kpis: [
      { label: 'Open Orders', value: '22', trend: -8.3, insight: '6 awaiting price confirmation from management', sparkline: [32,30,28,26,28,24,26,23,25,24,23,22] },
      { label: 'Pending Dispatch', value: '12', trend: -20.0, insight: 'Down from 15 — Redhills warehouse throughput up', sparkline: [22,20,18,17,16,15,14,14,13,13,12,12] },
      { label: 'Dispatched Today', value: '28', trend: +16.7, insight: '14 tanker · 8 drum · 6 carboy shipments', sparkline: [18,19,20,22,21,23,22,24,25,26,27,28] },
      { label: 'On-Time Rate', value: '96.1%', trend: +4.2, insight: 'SLA compliance best in 12 months', sparkline: [88,89,90,91,91.5,92,93,93.5,94,95,95.5,96.1] }
    ],
    statusOverview: {
      labels: ['Open', 'Confirmed', 'Dispatched', 'In Transit', 'Delivered'],
      data: [22, 12, 28, 18, 75],
      colors: ['#60a5fa', '#fbbf24', '#c084fc', '#fb923c', '#34d399']
    },
    onTimeVsDelayed: {
      labels: months,
      onTime: [86, 88, 87, 90, 89, 92, 91, 93, 94, 95, 95, 96],
      delayed: [14, 12, 13, 10, 11, 8, 9, 7, 6, 5, 5, 4]
    },
    recentOrders: [
      { id: 'SO-4821', customer: 'Ashok Leyland', product: 'Toluene', qty: '24 MT', value: '₹12.48 L', status: 'dispatched', date: '19 May' },
      { id: 'SO-4820', customer: 'Saint-Gobain Glass', product: 'Caustic Soda Lye', qty: '18 MT', value: '₹6.48 L', status: 'in-transit', date: '19 May' },
      { id: 'SO-4819', customer: 'Asian Paints', product: 'Mixed Xylene', qty: '30 MT', value: '₹18.60 L', status: 'confirmed', date: '19 May' },
      { id: 'SO-4818', customer: 'Syngenta India', product: 'Sulphuric Acid', qty: '40 MT', value: '₹11.60 L', status: 'delivered', date: '18 May' },
      { id: 'SO-4817', customer: 'Ramco Cements', product: 'Hydrochloric Acid', qty: '25 MT', value: '₹5.75 L', status: 'delivered', date: '18 May' },
      { id: 'SO-4816', customer: 'TVS Motor', product: 'MEG', qty: '12 MT', value: '₹9.24 L', status: 'open', date: '18 May' },
      { id: 'SO-4815', customer: 'Dalmia Bharat', product: 'Acetone', qty: '8 MT', value: '₹4.96 L', status: 'dispatched', date: '17 May' },
      { id: 'SO-4814', customer: 'Chemplast Sanmar', product: 'Propylene Glycol', qty: '15 MT', value: '₹11.25 L', status: 'delivered', date: '17 May' }
    ]
  };

  // ─── INVENTORY DASHBOARD ───
  // Tally Source: Stock Summary + Godown Summary + Stock Item Masters + Ageing Analysis
  const inventory = {
    kpis: [
      { label: 'Stock Value', value: '₹12.8 Cr', trend: -3.1, insight: 'Optimized — carrying cost down ₹42L vs Q3', sparkline: [14.2,13.8,13.6,13.4,13.2,13.0,12.9,13.1,13.0,12.9,12.8,12.8] },
      { label: 'Low Stock SKUs', value: '8', trend: +14.3, insight: 'Caustic Soda Lye critical · HCl & MEK warning', sparkline: [5,5,6,6,5,6,7,7,6,7,7,8] },
      { label: 'Overstock Items', value: '3', trend: -40.0, insight: 'CPW & Stearic Acid cleared via spot sales', sparkline: [8,7,7,6,6,5,5,5,4,4,3,3] },
      { label: 'Avg Turnover', value: '4.8x', trend: +8.1, insight: 'Acids fastest at 6.2x · Specialty slowest 1.4x', sparkline: [3.8,3.9,4.0,4.1,4.2,4.3,4.4,4.5,4.5,4.6,4.7,4.8] }
    ],
    categoryWise: {
      labels: ['Acids', 'Aromatic Solvents', 'Alcohols & Ethers', 'Glycols', 'Chemical Powders', 'Plasticizers'],
      data: [3.2, 2.8, 2.4, 1.8, 1.5, 1.1],
      units: ['420 MT', '280 MT', '195 MT', '110 MT', '85 MT', '62 MT']
    },
    movement: [
      { item: 'Caustic Soda Lye', opening: 28, purchased: 180, sold: 196, transferred: 7, closing: 5, unit: 'MT' },
      { item: 'Mono Ethylene Glycol', opening: 42, purchased: 120, sold: 108, transferred: 12, closing: 42, unit: 'MT' },
      { item: 'Toluene', opening: 35, purchased: 160, sold: 152, transferred: 8, closing: 35, unit: 'MT' },
      { item: 'Sulphuric Acid', opening: 85, purchased: 280, sold: 295, transferred: 15, closing: 55, unit: 'MT' },
      { item: 'Isopropyl Alcohol', opening: 22, purchased: 80, sold: 72, transferred: 5, closing: 25, unit: 'MT' },
      { item: 'Acetone', opening: 18, purchased: 65, sold: 58, transferred: 4, closing: 21, unit: 'MT' }
    ],
    thresholds: [
      { item: 'Caustic Soda Lye', current: 5, reorder: 15, max: 100, status: 'critical' },
      { item: 'Hydrochloric Acid', current: 12, reorder: 20, max: 80, status: 'warning' },
      { item: 'Methyl Ethyl Ketone', current: 8, reorder: 12, max: 60, status: 'warning' },
      { item: 'Chlorinated Paraffin Wax', current: 48, reorder: 10, max: 40, status: 'overstock' },
      { item: 'Stearic Acid', current: 38, reorder: 8, max: 30, status: 'overstock' }
    ]
  };

  // ─── PROCUREMENT DASHBOARD ───
  // Tally Source: Purchase Register + Outstanding Reports + Party Ledgers + Stock Journal
  const procurement = {
    kpis: [
      { label: 'Total Spend YTD', value: '₹68.2 Cr', trend: +11.4, insight: 'Crude-linked chemicals driving 8% unit cost rise', sparkline: [4.8,5.2,5.4,5.8,5.6,6.0,5.7,6.1,5.8,6.0,5.6,5.9] },
      { label: 'Open POs', value: '18', trend: -10.0, insight: '6 awaiting vendor dispatch confirmation', sparkline: [28,26,24,22,23,21,20,20,19,19,18,18] },
      { label: 'Avg Lead Time', value: '3.8 days', trend: -13.6, insight: 'Down from 4.4 days — new Reliance logistics route', sparkline: [5.2,5.0,4.8,4.6,4.5,4.4,4.3,4.2,4.1,4.0,3.9,3.8] },
      { label: 'MSME Compliance', value: '97.2%', trend: +3.8, insight: 'All payments within 45-day statutory window', sparkline: [90,91,92,93,93.5,94,94.5,95,95.5,96,96.5,97.2] }
    ],
    purchaseTrend: {
      labels: months,
      data: [4.8, 5.2, 5.4, 5.8, 5.6, 6.0, 5.7, 6.1, 5.8, 6.0, 5.6, 5.9]
    },
    supplierSpend: {
      labels: ['Dow Chemical', 'Reliance Industries', 'GACL', 'Aditya Birla', 'Clariant / India Glycols'],
      data: [16.4, 12.8, 10.2, 8.6, 7.4],
      colors: ['#34d399', '#60a5fa', '#fbbf24', '#c084fc', '#fb923c']
    },
    payables: {
      buckets: ['0–30 days', '31–60 days', '61–90 days', '90+ days'],
      amounts: [4.2, 2.0, 1.0, 0.4],
      counts: [48, 22, 9, 4],
      next7Days: '₹1.2 Cr'
    },
    msmeTracking: [
      { vendor: 'Viswaat Chemicals', amount: '₹28.4 L', dueIn: 3, status: 'urgent' },
      { vendor: 'Samuda Chemical Complex', amount: '₹14.2 L', dueIn: 6, status: 'due-soon' },
      { vendor: 'Kanoria Chemicals', amount: '₹9.8 L', dueIn: 12, status: 'on-track' },
      { vendor: 'Vance Bioenergy', amount: '₹6.4 L', dueIn: 22, status: 'on-track' },
      { vendor: 'Accord Chemicals', amount: '₹4.8 L', dueIn: 8, status: 'due-soon' }
    ],
    itcReversal: [
      { invoice: 'PI-25-6842', vendor: 'Viswaat Chemicals', amount: '₹2.12 L', risk: 'high', reason: 'GSTR-1 not filed for Dec 2025' },
      { invoice: 'PI-25-6780', vendor: 'Samuda Chemical', amount: '₹1.28 L', risk: 'medium', reason: 'GSTR-2B mismatch — value difference' },
      { invoice: 'PI-25-6715', vendor: 'Accord Chemicals', amount: '₹0.86 L', risk: 'low', reason: 'Minor HSN code discrepancy' }
    ]
  };

  return { company, tallyConfig, overview, sales, orders, inventory, procurement, fmt, months };
})();
