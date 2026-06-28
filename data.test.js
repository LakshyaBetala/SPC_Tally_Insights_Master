// data.test.js — Data Structure, Integrity & Formatting Tests
const React = require('react');
global.React = React;
window.React = React;

// Load the data module which sets window.SPC
require('./data.jsx');

const SPC = window.SPC;

// ── Data Structure Integrity ──────────────────────────────────────────────

describe('SPC Data Structure Integrity', () => {
  test('window.SPC exists and is an object', () => {
    expect(typeof SPC).toBe('object');
    expect(SPC).not.toBeNull();
  });

  test('COMPANY has all required fields', () => {
    const { COMPANY } = SPC;
    expect(COMPANY).toBeDefined();
    expect(typeof COMPANY.name).toBe('string');
    expect(typeof COMPANY.fy).toBe('string');
    expect(COMPANY.name.length).toBeGreaterThan(0);
  });

  test('MONTHS array has exactly 12 entries Apr–Mar', () => {
    expect(SPC.MONTHS).toHaveLength(12);
    expect(SPC.MONTHS[0]).toBe('Apr');
    expect(SPC.MONTHS[11]).toBe('Mar');
  });

  test('HEADLINE array has exactly 4 KPI cards', () => {
    expect(SPC.HEADLINE).toHaveLength(4);
    const ids = SPC.HEADLINE.map(h => h.id);
    expect(ids).toContain('revenue');
    expect(ids).toContain('profit');
    expect(ids).toContain('recv');
    expect(ids).toContain('cash');
  });

  test('every HEADLINE item has required KPI fields', () => {
    SPC.HEADLINE.forEach(h => {
      expect(h).toHaveProperty('id');
      expect(h).toHaveProperty('label');
      expect(h).toHaveProperty('value');
      expect(h).toHaveProperty('unit');
      expect(h).toHaveProperty('dir');
      expect(h).toHaveProperty('series');
      expect(Array.isArray(h.series)).toBe(true);
    });
  });
});

// ── P&L Structure ─────────────────────────────────────────────────────────

describe('P&L Data Structure', () => {
  test('PNL has 8 line items', () => {
    expect(SPC.PNL).toHaveLength(8);
  });

  test('PNL includes Turnover, Gross Profit, EBITDA, and Net Profit', () => {
    const items = SPC.PNL.map(p => p.item);
    expect(items).toContain('Turnover (Net Sales)');
    expect(items).toContain('Gross Profit');
    expect(items).toContain('EBITDA');
    expect(items).toContain('Net Profit (PAT)');
  });

  test('every PNL row has cy and ly fields (numeric)', () => {
    SPC.PNL.forEach(row => {
      expect(typeof row.cy).toBe('number');
      expect(typeof row.ly).toBe('number');
    });
  });

  test('PNL rows have correct kind classifications', () => {
    const kinds = SPC.PNL.map(p => p.kind);
    expect(kinds.filter(k => k === 'head')).toHaveLength(1);
    expect(kinds.filter(k => k === 'grand')).toHaveLength(1);
    expect(kinds.filter(k => k === 'total').length).toBeGreaterThanOrEqual(2);
  });
});

// ── Receivables Aging Integrity ──────────────────────────────────────────

describe('Receivables Aging Data', () => {
  test('RECV_AGING has 4 aging buckets', () => {
    expect(SPC.RECV_AGING).toHaveLength(4);
  });

  test('aging buckets are in correct order (Current → 90+)', () => {
    const buckets = SPC.RECV_AGING.map(b => b.bucket);
    expect(buckets[0]).toMatch(/Current|0.30/);
    expect(buckets[3]).toMatch(/90\+/);
  });

  test('each aging bucket has amt, parties, and color', () => {
    SPC.RECV_AGING.forEach(b => {
      expect(b).toHaveProperty('amt');
      expect(b).toHaveProperty('parties');
      expect(b).toHaveProperty('color');
      expect(typeof b.amt).toBe('number');
    });
  });
});

// ── Working Capital Fields ───────────────────────────────────────────────

describe('Working Capital Data', () => {
  test('WORKING_CAPITAL has required fields', () => {
    const wc = SPC.WORKING_CAPITAL;
    expect(wc).toHaveProperty('receivables');
    expect(wc).toHaveProperty('payables');
    expect(wc).toHaveProperty('stock');
    expect(wc).toHaveProperty('cash');
    expect(wc).toHaveProperty('dso');
    expect(wc).toHaveProperty('dpo');
    expect(wc).toHaveProperty('ccc');
  });

  test('all Working Capital values are numeric', () => {
    const wc = SPC.WORKING_CAPITAL;
    Object.values(wc).forEach(v => {
      expect(typeof v).toBe('number');
    });
  });
});

// ── KPI Arrays Structural Validation ─────────────────────────────────────

describe('KPI Array Structures', () => {
  const kpiArrays = [
    { name: 'SALES_KPIS', key: 'SALES_KPIS', expectedIds: ['rev', 'vol', 'rate', 'cust'] },
    { name: 'RECV_KPIS', key: 'RECV_KPIS', expectedIds: ['out', 'over', 'dso', 'coll'] },
    { name: 'STOCK_KPIS', key: 'STOCK_KPIS', expectedIds: ['val', 'turn', 'dead', 'low'] },
    { name: 'PUR_KPIS', key: 'PUR_KPIS', expectedIds: ['spend', 'pay', 'lead', 'vend'] },
  ];

  kpiArrays.forEach(({ name, key, expectedIds }) => {
    test(`${name} has ${expectedIds.length} items with correct IDs`, () => {
      const arr = SPC[key];
      expect(arr).toHaveLength(expectedIds.length);
      const ids = arr.map(k => k.id);
      expectedIds.forEach(id => expect(ids).toContain(id));
    });
  });

  test('every KPI item across all arrays has required fields', () => {
    const allKpis = [
      ...SPC.SALES_KPIS,
      ...SPC.RECV_KPIS,
      ...SPC.STOCK_KPIS,
      ...SPC.PUR_KPIS,
    ];
    allKpis.forEach(k => {
      expect(k).toHaveProperty('id');
      expect(k).toHaveProperty('label');
      expect(k).toHaveProperty('value');
      expect(k).toHaveProperty('unit');
      expect(k).toHaveProperty('dir');
      expect(['up', 'down']).toContain(k.dir);
      expect(k).toHaveProperty('series');
      expect(Array.isArray(k.series)).toBe(true);
    });
  });
});

// ── Payables Aging & MSME ────────────────────────────────────────────────

describe('Payables & MSME Data', () => {
  test('PAY_AGING has 4 aging buckets', () => {
    expect(SPC.PAY_AGING).toHaveLength(4);
  });

  test('PAY_AGING has amt, bills, and color fields', () => {
    SPC.PAY_AGING.forEach(b => {
      expect(b).toHaveProperty('amt');
      expect(b).toHaveProperty('bills');
      expect(b).toHaveProperty('color');
    });
  });

  test('MSME_QUEUE is an array', () => {
    expect(Array.isArray(SPC.MSME_QUEUE)).toBe(true);
  });
});

// ── Empty Array Defaults ─────────────────────────────────────────────────

describe('Default Empty Arrays', () => {
  const emptyArrayKeys = [
    'CATEGORY_SALES', 'TOP_PRODUCTS', 'TOP_PARTIES',
    'RECV_LEDGER', 'STOCK_BY_CAT', 'STOCK_ALERTS',
    'TOP_SUPPLIERS', 'ALERTS', 'ALERTS_FULL',
    'ALERT_RULES', 'REPORT_GROUPS', 'SCHEDULED',
  ];

  emptyArrayKeys.forEach(key => {
    test(`${key} exists and is an array`, () => {
      expect(Array.isArray(SPC[key])).toBe(true);
    });
  });
});
