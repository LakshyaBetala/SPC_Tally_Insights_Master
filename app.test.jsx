const React = require('react');
const { render, screen, fireEvent } = require('@testing-library/react');

global.React = React;
window.React = React;
window.ReactDOM = { createRoot: () => ({ render: () => {} }) };
document.body.innerHTML = '<div id="root"></div>';

// Mock window.SPC
window.SPC = {
  COMPANY: { name: 'Test Co', fy: 'FY23' },
  META: { syncedAt: new Date().toISOString() },
};
window.uS = React.useState;
window.uE = React.useEffect;

// Dummy components
window.Icon = ({ name }) => <span>{name}</span>;
window.OverviewView = () => <div data-testid="overview-view">OverviewView</div>;
window.SalesView = () => <div data-testid="sales-view">SalesView</div>;
window.ReceivablesView = () => <div data-testid="receivables-view">ReceivablesView</div>;
window.SuppliersView = () => <div data-testid="suppliers-view">SuppliersView</div>;
window.StockView = () => <div data-testid="stock-view">StockView</div>;
window.AlertsView = () => <div data-testid="alerts-view">AlertsView</div>;
window.ReportsView = () => <div data-testid="reports-view">ReportsView</div>;
window.PartyDrawer = () => <div data-testid="party-drawer">PartyDrawer</div>;
window.useTweaks = (defaults) => [defaults, () => {}];
window.TweaksPanel = ({ children }) => <div data-testid="tweaks-panel">{children}</div>;
window.TweakSection = ({ children }) => <div>{children}</div>;
window.TweakControl = () => <div>Control</div>;
window.TweakRadio = () => <div>Radio</div>;
window.TweakToggle = () => <div>Toggle</div>;

const { App } = require('./app.jsx');

describe('App Component Navigation', () => {
  beforeEach(() => {
    // Reset location hash
    window.location.hash = '';
  });

  test('renders Sidebar', () => {
    render(<App />);
    expect(screen.getByText(/Supreme Petro/i)).toBeTruthy();
  });

  test('renders OverviewView by default', () => {
    render(<App />);
    expect(screen.getByTestId('overview-view')).toBeTruthy();
  });

  test('renders SalesView when nav item is clicked', () => {
    render(<App />);
    const salesNav = screen.getByText('Sales');
    fireEvent.click(salesNav);
    expect(screen.getByTestId('sales-view')).toBeTruthy();
  });

  test('renders ReceivablesView when nav item is clicked', () => {
    render(<App />);
    const recvNav = screen.getByText('Udhaari');
    fireEvent.click(recvNav);
    expect(screen.getByTestId('receivables-view')).toBeTruthy();
  });

  test('renders SuppliersView when nav item is clicked', () => {
    render(<App />);
    const suppNav = screen.getByText('Suppliers');
    fireEvent.click(suppNav);
    expect(screen.getByTestId('suppliers-view')).toBeTruthy();
  });

  test('renders StockView when nav item is clicked', () => {
    render(<App />);
    const stockNav = screen.getByText('Stock');
    fireEvent.click(stockNav);
    expect(screen.getByTestId('stock-view')).toBeTruthy();
  });
});

describe('App Component Topbar & Drawer', () => {
  test('updates global search state when typing', () => {
    render(<App />);
    const input = screen.getByPlaceholderText('Search party, product, CAS no, bill…');
    fireEvent.change(input, { target: { value: 'test query' } });
    expect(input.value).toBe('test query');
  });

  test('renders PartyDrawer', () => {
    render(<App />);
    expect(screen.getByTestId('party-drawer')).toBeTruthy();
  });
});
