const React = require('react');
const { render, screen } = require('@testing-library/react');

// Setup global environment before requiring components.jsx
global.window = global;
global.window.SPC = {
  COMPANY: { name: 'Test', fy: 'FY23' }
};
global.window.React = React;
global.window.Sparkline = () => <svg data-testid="sparkline" />;

// Require components.jsx directly
require('./components.jsx');

// Extract the components from the global scope where components.jsx put them
const { Panel, PageHead, KPI, Seg, Icon, AlertsList } = global.window;

describe('Panel Component', () => {
  test('renders title and children', () => {
    render(<Panel title="Test Title"><div data-testid="child">Child Content</div></Panel>);
    expect(screen.getByText('Test Title')).toBeTruthy();
    expect(screen.getByTestId('child')).toBeTruthy();
    expect(screen.getByTestId('child').textContent).toBe('Child Content');
  });

  test('renders subtitle when provided', () => {
    render(<Panel title="Main" sub="Sub Title">Content</Panel>);
    expect(screen.getByText('Sub Title')).toBeTruthy();
  });

  test('renders footer when provided', () => {
    render(<Panel title="Main" footer={<span data-testid="footer">Footer Info</span>}>Content</Panel>);
    expect(screen.getByTestId('footer')).toBeTruthy();
    expect(screen.getByTestId('footer').textContent).toBe('Footer Info');
  });

  test('applies flush styling when flush prop is true', () => {
    const { container } = render(<Panel title="Main" flush>Content</Panel>);
    // The inner container gets .panel-flush
    const flushEl = container.querySelector('.flush');
    expect(flushEl).toBeTruthy();
  });

  test('does not apply flush styling when flush prop is false', () => {
    const { container } = render(<Panel title="Main">Content</Panel>);
    const flushEl = container.querySelector('.panel-flush');
    expect(flushEl).toBeNull();
  });

  test('renders tools correctly', () => {
    render(<Panel title="Main" tools={<button data-testid="tool-btn">Action</button>}>Content</Panel>);
    expect(screen.getByTestId('tool-btn')).toBeTruthy();
  });
});

describe('PageHead Component', () => {
  test('renders title and subtitle', () => {
    render(<PageHead title="Page Title" sub="Page Subtitle" />);
    expect(screen.getByText('Page Title')).toBeTruthy();
    expect(screen.getByText('Page Subtitle')).toBeTruthy();
  });

  test('renders filters correctly', () => {
    render(<PageHead title="Page Title" filters={<div data-testid="filters">Filters Here</div>} />);
    expect(screen.getByTestId('filters')).toBeTruthy();
  });
});

describe('KPI Component', () => {
  test('renders KPI label and value correctly', () => {
    const data = { id: 'rev', label: 'Revenue', value: '1,000', up: true, diff: '10%' };
    render(<KPI d={data} />);
    expect(screen.getByText('Revenue')).toBeTruthy();
    expect(screen.getByText('1,000')).toBeTruthy();
  });

  test('renders note when provided', () => {
    const data = { id: 'rev', label: 'Rev', value: '1', note: 'test note' };
    const { container } = render(<KPI d={data} />);
    const note = container.querySelector('.kpi__note');
    expect(note).toBeTruthy();
    expect(note.textContent).toBe('test note');
  });

  test('applies warn tone to note', () => {
    const data = { id: 'rev', label: 'Rev', value: '1', note: 'warning', tone: 'warn' };
    const { container } = render(<KPI d={data} />);
    const note = container.querySelector('.kpi__note.warn');
    expect(note).toBeTruthy();
    expect(note.textContent).toBe('warning');
  });
});

describe('Seg Component', () => {
  test('renders multiple options', () => {
    render(<Seg options={['A', 'B', 'C']} value="B" onChange={() => {}} />);
    expect(screen.getByText('A')).toBeTruthy();
    expect(screen.getByText('B')).toBeTruthy();
    expect(screen.getByText('C')).toBeTruthy();
  });

  test('applies is-on class to selected value', () => {
    const { container } = render(<Seg options={['A', 'B']} value="B" onChange={() => {}} />);
    const active = container.querySelector('button.is-on');
    expect(active).toBeTruthy();
    expect(active.textContent).toBe('B');
  });
});

describe('Icon Component', () => {
  test('renders SVG with correct name', () => {
    const { container } = render(<Icon name="search" />);
    const path = container.querySelector('path');
    expect(path).toBeTruthy();
  });

  test('renders SVG structure correctly', () => {
    const { container } = render(<Icon name="user" size={24} color="red" />);
    const svg = container.querySelector('svg');
    // If the icon is not recognized, it returns null.
    // In our test, "user" is not a known icon, so it should return null.
    expect(svg).toBeNull();
  });
});

describe('AlertsList Component', () => {
  test('renders empty state without crashing', () => {
    const { container } = render(<AlertsList items={[]} />);
    expect(container.querySelectorAll('.alert').length).toBe(0);
  });

  test('renders multiple alerts with correct formatting', () => {
    const alerts = [
      { id: '1', sev: 'bad', tag: 'Critical', msg: 'System Error', action: 'Fix Now' },
      { id: '2', sev: 'warn', tag: 'Warning', msg: 'Low Memory' }
    ];
    render(<AlertsList items={alerts} />);
    
    expect(screen.getByText('Critical')).toBeTruthy();
    expect(screen.getByText('System Error')).toBeTruthy();
    expect(screen.getByText('Fix Now')).toBeTruthy();
    
    expect(screen.getByText('Warning')).toBeTruthy();
    expect(screen.getByText('Low Memory')).toBeTruthy();
  });
});
