const React = require('react');
const { render, screen } = require('@testing-library/react');

// Mock window.SPC
window.SPC = {
  COMPANY: { name: 'Test Co', fy: 'FY23' },
  TOP_PARTIES: [
    { party: 'Alpha Industries', cy: 1000, group: 'Chemicals' },
    { party: 'Beta Traders', cy: 2000, group: 'Textiles' },
    { party: 'Gamma Corp', cy: 500, group: 'Software' }
  ],
  RECV_LEDGER: [
    { party: 'Alpha Industries', group: 'Chemicals', out: 100, overdue: 50, days: 30, terms: 30, flag: 'ok' },
    { party: 'Beta Traders', group: 'Textiles', out: 200, overdue: 10, days: 15, terms: 30, flag: 'ok' }
  ],
  RECV_KPIS: [{ id: 1, label: 'test' }],
  RECV_AGING: [],
  SALES_KPIS: [{ id: 1, label: 'sales test' }],
  CATEGORY_SALES: [{ cat: 'test', skus: 1, vol: 1, cy: 100 }],
  TOP_PRODUCTS: [],
  HEADLINE: [],
  REVENUE_YOY: [],
  TOP_5_SOLD: [],
  PROFIT_TREND: [],
  PNL: [],
  ALERTS: [],
  WORKING_CAPITAL: { receivables: 100, payables: 50, stock: 200, cash: 50, dso: 30, dsoLy: 35, dpo: 40, dpoLy: 38, ccc: 20, ccyLy: 25 }
};
window.uS = React.useState;

// Dummy components
window.PageHead = ({ title }) => <div>{title}</div>;
window.Panel = ({ title, children }) => <div><h1>{title}</h1>{children}</div>;
window.Donut = () => <div>Donut</div>;
window.HBars = ({ rows }) => (
  <ul data-testid="hbars">
    {rows.map(r => <li key={r.party}>{r.party}</li>)}
  </ul>
);
window.Icon = () => <span>Icon</span>;
window.Seg = () => <span>Seg</span>;
window.KPI = () => <span>KPI</span>;
window.AgingBars = () => <span>AgingBars</span>;
window.GroupedBars = () => <span>GroupedBars</span>;
window.AlertsList = () => <span>AlertsList</span>;

const { OverviewView, SalesView, ReceivablesView } = require('./views-a.jsx');

describe('OverviewView Component', () => {
  test('renders page head correctly', () => {
    render(<OverviewView />);
    expect(screen.getByText('Business at a Glance')).toBeTruthy();
  });
});

describe('SalesView Component', () => {
  test('renders page head correctly', () => {
    render(<SalesView query="" />);
    expect(screen.getByText('Sales')).toBeTruthy();
  });
});

describe('ReceivablesView Component', () => {
  test('renders page head correctly', () => {
    render(<ReceivablesView query="" />);
    expect(screen.getByText('Receivables — Udhaari')).toBeTruthy();
  });
});

describe('SalesView Search Filtering', () => {
  test('renders all top parties when query is empty', () => {
    render(<SalesView query="" />);
    const list = screen.getByTestId('hbars');
    expect(list.textContent).toContain('Alpha Industries');
    expect(list.textContent).toContain('Beta Traders');
    expect(list.textContent).toContain('Gamma Corp');
  });

  test('filters top parties by query text', () => {
    render(<SalesView query="beta" />);
    const list = screen.getByTestId('hbars');
    expect(list.textContent).not.toContain('Alpha Industries');
    expect(list.textContent).toContain('Beta Traders');
    expect(list.textContent).not.toContain('Gamma Corp');
  });

  test('filters top parties by industry', () => {
    render(<SalesView query="software" />);
    const list = screen.getByTestId('hbars');
    expect(list.textContent).not.toContain('Alpha Industries');
    expect(list.textContent).not.toContain('Beta Traders');
    expect(list.textContent).toContain('Gamma Corp');
  });

});

describe('ReceivablesView Search Filtering', () => {
  test('filters ledger table by query text', () => {
    render(<ReceivablesView query="beta" />);
    expect(screen.getByText('Beta Traders')).toBeTruthy();
    expect(screen.queryByText('Alpha Industries')).toBeNull();
  });

  test('shows empty state when no matches found', () => {
    render(<ReceivablesView query="xyznonexistent" />);
    expect(screen.getByText('No parties found matching "xyznonexistent"')).toBeTruthy();
  });
});
