const React = require('react');
const { render, screen } = require('@testing-library/react');

global.window = global;
global.window.React = React;

// Dummy components
window.PageHead = ({ title, sub, filters }) => <div data-testid="pagehead"><h1>{title}</h1><h2>{sub}</h2>{filters}</div>;
window.Panel = ({ title, sub, children }) => <div data-testid="panel"><h3>{title}</h3><h4>{sub}</h4>{children}</div>;
window.Donut = () => <div data-testid="donut">Donut</div>;
window.HBars = ({ rows }) => (
  <ul data-testid="hbars">
    {rows.map(r => <li key={r.party || r.item}>{r.party || r.item}</li>)}
  </ul>
);
window.Icon = () => <span>Icon</span>;
window.Seg = ({ options }) => <div data-testid="seg">{options.join(',')}</div>;
window.KPI = ({ d }) => <div data-testid="kpi">{d.label}</div>;
window.AlertsList = () => <div data-testid="alerts">AlertsList</div>;
window.AgingBars = () => <div data-testid="agingbars">AgingBars</div>;

// Mocks for SPC
window.SPC = {
  COMPANY: { name: 'Test Co' },
  STOCK_KPIS: [
    { id: 'val', label: 'Stock Value', value: '1.2000' },
    { id: 'items', label: 'SKUs', value: '45' }
  ],
  STOCK_BY_CAT: [
    { cat: 'Acids', val: 0.5 },
    { cat: 'Solvents', val: 0.7 }
  ],
  STOCK_ALERTS: [
    { sku: 'Sulfuric Acid', cas: '7664-93-9', cur: 10, max: 100, re: 20 }
  ],
  PUR_KPIS: [
    { id: 'payables', label: 'Payables', value: '2.5000' }
  ],
  TOP_SUPPLIERS: [
    { name: 'Supplier A', spend: 1.0, share: 40, skus: 5, color: 'red' },
    { name: 'Supplier B', spend: 1.5, share: 60, skus: 10, color: 'blue' }
  ],
  PAYMENT_RUN: [
    { party: 'Supplier C', amt: 50000, due: 'Today' }
  ],
  PAY_AGING: [
    { bucket: '0-30', amt: 1.0, bills: 10, color: 'green' }
  ],
  MSME_QUEUE: [
    { vendor: 'Vendor A', amt: 0.5, due: 'In 5 days', prio: 'High' }
  ]
};

// Require the view (which attaches components to window)
require('./views-b.jsx');
const { StockView, SuppliersView } = global.window;

describe('StockView Component', () => {
  test('renders page head correctly', () => {
    render(<StockView />);
    expect(screen.getByText('Stock — Maal')).toBeTruthy();
    expect(screen.getByText("What's at the warehouse, what's moving, what's stuck")).toBeTruthy();
    expect(screen.getByTestId('seg').textContent).toBe('All,Acids,Solvents,Glycols');
  });

  test('renders KPIs', () => {
    const { container } = render(<StockView />);
    const kpis = container.querySelectorAll('[data-testid="kpi"]');
    expect(kpis.length).toBe(2);
    expect(screen.getByText('Stock Value')).toBeTruthy();
    expect(screen.getByText('SKUs')).toBeTruthy();
  });

  test('renders donut chart panel', () => {
    render(<StockView />);
    expect(screen.getByText('Stock Value by Category')).toBeTruthy();
    expect(screen.getByTestId('donut')).toBeTruthy();
  });

  test('renders alerts', () => {
    render(<StockView />);
    expect(screen.getByText('Reorder & Overstock Alerts')).toBeTruthy();
    expect(screen.getByText('Sulfuric Acid')).toBeTruthy();
  });
});

describe('SuppliersView Component', () => {
  test('renders page head correctly', () => {
    render(<SuppliersView />);
    expect(screen.getByText('Suppliers & Purchases')).toBeTruthy();
  });

  test('renders KPIs', () => {
    render(<SuppliersView />);
    expect(screen.getByText('Payables')).toBeTruthy();
  });

  test('renders top suppliers table rows', () => {
    render(<SuppliersView />);
    // The top suppliers are rendered as a table in SuppliersView, not using HBars!
    expect(screen.getByText('Supplier A')).toBeTruthy();
    expect(screen.getByText('Supplier B')).toBeTruthy();
    expect(screen.getByText('₹1.0000 Cr')).toBeTruthy();
    expect(screen.getByText('40.0000%')).toBeTruthy();
  });

  test('renders MSME payment queue panel', () => {
    render(<SuppliersView />);
    expect(screen.getByText('MSME Payment Queue')).toBeTruthy();
    expect(screen.getByText('Vendor A')).toBeTruthy();
    expect(screen.getByText('₹0.5000 Cr')).toBeTruthy();
    expect(screen.getByText('In 5 days')).toBeTruthy();
  });
});
