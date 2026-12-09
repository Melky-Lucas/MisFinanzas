import { formatDOP, formatPeriodLabel, getCurrentPeriod } from './formatters';

describe('formatters', () => {
  it('formats positive and negative amounts in RD$', () => {
    expect(formatDOP(1250)).toBe('RD$ 1,250.00');
    expect(formatDOP(-350.5)).toBe('-RD$ 350.50');
    expect(formatDOP(0)).toBe('RD$ 0.00');
  });

  it('builds YYYY-MM period from a Date', () => {
    const date = new Date(2026, 11, 8); // Diciembre 2026
    expect(getCurrentPeriod(date)).toBe('2026-12');
  });

  it('formats a valid period label in Spanish', () => {
    const label = formatPeriodLabel('2026-12').toLowerCase();
    expect(label).toContain('2026');
    expect(label).toContain('diciembre');
  });
});
