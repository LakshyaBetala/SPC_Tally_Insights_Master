const { calculateTurnover, toCr, parseAmount, ageBucket } = require('./utils');

describe('Turnover Calculation', () => {
  test('prioritizes Daybook Vouchers (totalRevenue) over Trial Balance (turnover) when Trial Balance is misleadingly non-zero', () => {
    const trialBalanceTurnover = 200000; 
    const totalRevenue = 15000000;
    
    expect(calculateTurnover(trialBalanceTurnover, totalRevenue)).toBe(15000000);
  });
  test('uses Trial Balance turnover if Daybook totalRevenue is 0', () => {
    expect(calculateTurnover(5000000, 0)).toBe(5000000);
  });
  test('uses Trial Balance turnover if Daybook totalRevenue is undefined or null', () => {
    expect(calculateTurnover(5000000, undefined)).toBe(5000000);
    expect(calculateTurnover(5000000, null)).toBe(5000000);
  });
  test('returns 0 if both are 0 or missing', () => {
    expect(calculateTurnover(0, 0)).toBe(0);
    expect(calculateTurnover(null, null)).toBe(0);
    expect(calculateTurnover(undefined, undefined)).toBe(0);
  });
});

describe('parseAmount', () => {
  test('parses comma-separated string to float', () => {
    expect(parseAmount('1,50,000.50')).toBe(150000.5);
  });
  test('returns 0 for invalid input', () => {
    expect(parseAmount('abc')).toBe(0);
    expect(parseAmount(null)).toBe(0);
    expect(parseAmount(undefined)).toBe(0);
  });
  test('handles string with spaces and commas correctly', () => {
    expect(parseAmount(' 1,40,00,000 ')).toBe(14000000);
  });
  test('handles already numeric values without failing', () => {
    expect(parseAmount(12345.67)).toBe(12345.67);
  });
  test('handles negative values correctly', () => {
    expect(parseAmount('-1,50,000')).toBe(-150000);
  });
});

describe('toCr', () => {
  test('converts values to Crores using absolute value', () => {
    expect(toCr(15000000)).toBe(1.5);
    expect(toCr(-15000000)).toBe(1.5);
  });
  test('handles small values converting to Crores', () => {
    expect(toCr(1400000)).toBe(0.14);
  });
  test('handles zero correctly', () => {
    expect(toCr(0)).toBe(0);
  });
  test('handles very large values correctly', () => {
    expect(toCr(12345678900)).toBe(1234.56789);
  });
});

describe('ageBucket', () => {
  test('correctly buckets aging days', () => {
    expect(ageBucket(15)).toBe('0-30');
    expect(ageBucket(45)).toBe('31-60');
    expect(ageBucket(75)).toBe('61-90');
    expect(ageBucket(100)).toBe('90+');
  });
  test('handles edge cases exactly on boundaries', () => {
    expect(ageBucket(30)).toBe('0-30');
    expect(ageBucket(60)).toBe('31-60');
    expect(ageBucket(90)).toBe('61-90');
  });
  test('handles zero and negative aging (not yet due)', () => {
    expect(ageBucket(0)).toBe('0-30');
    expect(ageBucket(-5)).toBe('0-30');
  });
});

describe('toCr Extended Logic', () => {
  test('returns NaN for non-numeric inputs', () => {
    expect(toCr(null)).toBe(0); // Math.abs(null) is 0
    expect(toCr(undefined)).toBeNaN();
    expect(toCr('abc')).toBeNaN();
  });
  test('does not format decimal places', () => {
    expect(toCr(1000000)).toBe(0.1);
    expect(toCr(1234567)).toBe(0.1234567);
  });
});

describe('parseAmount Extended Logic', () => {
  test('handles empty strings', () => {
    expect(parseAmount('')).toBe(0);
    expect(parseAmount('   ')).toBe(0);
  });
  test('handles strings with multiple commas and signs', () => {
    expect(parseAmount('-1,23,45,678.90')).toBe(-12345678.90);
    expect(parseAmount('1,00,000.00')).toBe(100000.00);
  });
});

describe('calculateTurnover Extended Logic', () => {
  test('returns 0 when all inputs are 0 or falsy', () => {
    expect(calculateTurnover(0, 0, 0)).toBe(0);
    expect(calculateTurnover(null, undefined, 0)).toBe(0);
  });
  
  test('prioritizes daybook vouchers over trial balance', () => {
    expect(calculateTurnover(50000, 100000, 0)).toBe(100000);
    expect(calculateTurnover(100000, 50000, 0)).toBe(50000);
  });

  test('falls back to trial balance if daybook is missing', () => {
    expect(calculateTurnover(50000, 0, 0)).toBe(50000);
  });

  test('falls back to receivables multiple if both are missing', () => {
    expect(calculateTurnover(0, 0, 10000)).toBe(62000); // 10000 * 6.2
  });
});
