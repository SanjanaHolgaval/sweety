import { describe, test, expect } from '@jest/globals';
import { validateReading } from '../../src/validators/readingValidator.js';

const valid = { date: '2026-12-15', slot: 'MORNING', value: 110 };

describe('validateReading', () => {
  test('accepts a valid reading', () => {
    const result = validateReading(valid);
    expect(result.isValid).toBe(true);
    expect(result.data.value).toBe(110);
  });

  test('requires a value', () => {
    expect(validateReading({ ...valid, value: '' }).errors.value).toBe(
      'Please enter a glucose value.'
    );
    expect(validateReading({ ...valid, value: undefined }).errors.value).toBe(
      'Please enter a glucose value.'
    );
  });

  test.each([39, 601, 110.5, 'abc'])('rejects value %p', (value) => {
    expect(validateReading({ ...valid, value }).errors.value).toBe(
      'Value must be between 40 and 600 mg/dl.'
    );
  });

  test.each([40, 600])('accepts the boundary value %p', (value) => {
    expect(validateReading({ ...valid, value }).isValid).toBe(true);
  });

  test('rejects a future date', () => {
    expect(validateReading({ ...valid, date: '2999-01-01' }).errors.date).toBe(
      'Date cannot be in the future.'
    );
  });

  test('rejects an impossible date', () => {
    expect(validateReading({ ...valid, date: '2026-02-31' }).errors.date).toBe(
      'Please enter a valid date.'
    );
  });

  test('rejects an unknown slot', () => {
    expect(validateReading({ ...valid, slot: 'MIDNIGHT' }).errors.slot).toBe(
      'Please choose a time slot.'
    );
  });
});