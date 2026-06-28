const React = require('react');
const { render, screen } = require('@testing-library/react');

// Setup global DOM for React
window.React = React;

// Setup mock components that views-c uses
window.Icon = ({ name }) => <span data-testid="icon">{name}</span>;
window.PageHead = ({ title, sub }) => (
  <div data-testid="pagehead">
    <h1>{title}</h1>
    <h2>{sub}</h2>
  </div>
);
window.Panel = ({ title, children }) => (
  <div data-testid="panel">
    <h3>{title}</h3>
    {children}
  </div>
);
window.AlertsList = () => <div data-testid="alertslist">AlertsList</div>;
window.Seg = ({ options }) => <div data-testid="seg">{options.join(',')}</div>;

// Mocks for SPC
window.SPC = {
  GLOBAL_ALERTS: [
    { type: 'warning', msg: 'A warning alert' }
  ],
  ALERTS_FULL: [
    { sev: 'critical', src: 'System', msg: 'Critical alert', time: '10:00 AM', status: 'open' },
    { sev: 'warning', src: 'Network', msg: 'Warning alert', time: '11:00 AM', status: 'open' },
    { sev: 'info', src: 'App', msg: 'Info alert', time: '12:00 PM', status: 'resolved' }
  ],
  ALERT_RULES: [
    { name: 'High Memory', desc: 'Memory > 90%', on: true }
  ],
  SCHEDULED: [
    { name: 'Daily Sales', when: 'Daily at 9:00 AM', to: 'sales@example.com', fmt: 'PDF', on: true }
  ],
  SCHEDULES: [
    { report: 'Daily Sales', to: 'sales@example.com', fmt: 'PDF', on: true }
  ],
  REPORT_GROUPS: [
    {
      group: 'Sales Reports',
      reports: [
        { name: 'Monthly Overview', desc: 'Overview of monthly sales', tags: ['Sales', 'Monthly'], last: '2 days ago', fmt: ['PDF', 'Excel'] }
      ]
    }
  ]
};

// Now require the views
require('./views-c.jsx');
const { AlertsView, ReportsView } = window;

describe('AlertsView Component', () => {
  test('renders page head correctly', () => {
    render(<AlertsView />);
    expect(screen.getByText('Alerts')).toBeTruthy();
  });

  test('renders alert items and rules', () => {
    render(<AlertsView />);
    expect(screen.getByText('Critical alert')).toBeTruthy();
    expect(screen.getByText('High Memory')).toBeTruthy();
  });
});

describe('ReportsView Component', () => {
  test('renders page head correctly', () => {
    render(<ReportsView />);
    expect(screen.getByText('Reports')).toBeTruthy();
  });

  test('renders scheduled exports table', () => {
    render(<ReportsView />);
    expect(screen.getByText('Daily Sales')).toBeTruthy();
    expect(screen.getByText('sales@example.com')).toBeTruthy();
    expect(screen.getAllByText('PDF').length).toBeGreaterThan(0);
  });

  test('renders report library groups and items', () => {
    render(<ReportsView />);
    expect(screen.getByText('Sales Reports')).toBeTruthy();
    expect(screen.getByText('Monthly Overview')).toBeTruthy();
    expect(screen.getByText('Overview of monthly sales')).toBeTruthy();
    expect(screen.getByText('updated 2 days ago')).toBeTruthy();
  });
});
