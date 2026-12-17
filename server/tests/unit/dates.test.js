import { describe, test, expect } from '@jest/globals';
import { getReportRanges, isValidDateString } from '../../src/utils/dates.js';

describe('getReportRanges', () => {
  test('gives the three ranges for 15 Dec 2026', () => {
    expect(getReportRanges('2026-12-15')).toEqual({
      daily: { from: '2026-12-15', to: '2026-12-15' },
      monthToDate: { from: '2026-12-01', to: '2026-12-15' },
      monthly: { from: '2026-11-01', to: '2026-11-30' },
    });
  });

  test('January rolls back to December of the previous year', () => {
    expect(getReportRanges('2026-01-10').monthly).toEqual({
      from: '2025-12-01',
      to: '2025-12-31',
    });
  });

  test('handles February in a leap year and a normal year', () => {
    expect(getReportRanges('2024-03-10').monthly.to).toBe('2024-02-29');
    expect(getReportRanges('2026-03-10').monthly.to).toBe('2026-02-28');
  });
});

describe('isValidDateString', () => {
  test('accepts real dates', () => {
    expect(isValidDateString('2026-12-15')).toBe(true);
  });

  test.each(['2026-02-31', '2026-13-01', '15-12-2026', '', null])(
    'rejects %p',
    (value) => {
      expect(isValidDateString(value)).toBe(false);
    }
  );
});