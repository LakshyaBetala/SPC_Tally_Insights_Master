const React = require('react');
const { render, screen } = require('@testing-library/react');
const fs = require('fs');
const path = require('path');

// Setup global environment before requiring charts.jsx
global.window = global;
global.window.React = React;

// Since charts.jsx uses useWidth which uses window.addEventListener, we need to mock it safely
global.window.addEventListener = jest.fn();
global.window.removeEventListener = jest.fn();

// Require charts.jsx directly
require('./charts.jsx');

const { Sparkline, LineChart, GroupedBars, Donut, HBars, AgingBars } = global.window;

describe('Sparkline Component', () => {
  test('renders an SVG', () => {
    const { container } = render(<Sparkline data={[1, 2, 3]} w={100} h={30} stroke="red" />);
    const svg = container.querySelector('svg');
    expect(svg).toBeTruthy();
    expect(svg.getAttribute('width')).toBe('100');
    expect(svg.getAttribute('height')).toBe('30');
  });

  test('renders empty when no data', () => {
    const { container } = render(<Sparkline data={[]} w={100} h={30} stroke="red" />);
    const path = container.querySelector('path');
    expect(path).toBeNull();
  });
});

describe('Donut Component', () => {
  test('renders donut chart with correct segments', () => {
    const data = [
      { label: 'A', value: 30, color: 'red' },
      { label: 'B', value: 70, color: 'blue' }
    ];
    const { container } = render(<Donut data={data} size={200} centerValue="100" centerLabel="Total" />);
    const svg = container.querySelector('svg');
    expect(svg).toBeTruthy();
    expect(screen.getByText('100')).toBeTruthy();
    expect(screen.getByText('Total')).toBeTruthy();
    
    const paths = container.querySelectorAll('path');
    expect(paths.length).toBe(2); // one path per segment
  });
});

describe('HBars Component', () => {
  test('renders horizontal bars with labels and values', () => {
    const rows = [
      { party: 'Alpha', group: 'Tech', cy: 500 }
    ];
    const { container } = render(
      <HBars rows={rows} labelKey="party" subKey="group" valKey="cy" valFmt={v => `$${v}`} />
    );
    expect(screen.getByText('Alpha')).toBeTruthy();
    expect(screen.getByText('Tech')).toBeTruthy();
    expect(screen.getByText('$500')).toBeTruthy();
  });

  test('calls onRowClick when a row is clicked', () => {
    const rows = [{ party: 'Alpha', group: 'Tech', cy: 500 }];
    const onRowClick = jest.fn();
    const { container } = render(
      <HBars rows={rows} labelKey="party" subKey="group" valKey="cy" valFmt={v => `$${v}`} onRowClick={onRowClick} />
    );
    const row = container.querySelector('.clickable');
    row.click();
    expect(onRowClick).toHaveBeenCalledWith(rows[0]);
  });
});

describe('AgingBars Component', () => {
  test('renders aging buckets', () => {
    const rows = [
      { bucket: '0-30', amt: 100, parties: 5, color: 'green' },
      { bucket: '31-60', amt: 50, parties: 2, color: 'yellow' }
    ];
    const { container } = render(<AgingBars rows={rows} countKey="parties" countLabel="parties" />);
    expect(screen.getByText('0-30')).toBeTruthy();
    expect(screen.getByText('31-60')).toBeTruthy();
    expect(screen.getByText('₹100.0000')).toBeTruthy();
    expect(screen.getByText('5 parties')).toBeTruthy();
  });
});
