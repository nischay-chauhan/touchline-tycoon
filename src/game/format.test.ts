import { describe, expect, it } from 'vitest';
import { formatMoney, formatSignedMoney } from './format';

describe('formatMoney', () => {
  it('renders thousands with a k suffix', () => {
    expect(formatMoney(500)).toBe('£500k');
    expect(formatMoney(80)).toBe('£80k');
  });

  it('renders millions with up to two decimals', () => {
    expect(formatMoney(1000)).toBe('£1M');
    expect(formatMoney(1200)).toBe('£1.2M');
    expect(formatMoney(15_000)).toBe('£15M');
    expect(formatMoney(12_340)).toBe('£12.34M');
  });

  it('renders zero without a suffix', () => {
    expect(formatMoney(0)).toBe('£0');
  });
});

describe('formatSignedMoney', () => {
  it('adds a sign for gains and losses', () => {
    expect(formatSignedMoney(250)).toBe('+£250k');
    expect(formatSignedMoney(-1500)).toBe('-£1.5M');
  });

  it('keeps zero unsigned', () => {
    expect(formatSignedMoney(0)).toBe('£0');
  });
});
