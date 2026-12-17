import { SLOT_KEYS, MIN_VALUE, MAX_VALUE } from '../constants.js';
import { isValidDateString, todayLocal } from '../utils/dates.js';

export function validateReading({ date, slot, value }) {
  const errors = {};

  // 1. Value is required
  if (value === undefined || value === null || String(value).trim() === '') {
    errors.value = 'Please enter a glucose value.';
  } else {
    // 2. Whole number between 40 and 600
    const number = Number(value);
    if (!Number.isInteger(number) || number < MIN_VALUE || number > MAX_VALUE) {
      errors.value = `Value must be between ${MIN_VALUE} and ${MAX_VALUE} mg/dl.`;
    }
  }

  if (!SLOT_KEYS.includes(slot)) {
    errors.slot = 'Please choose a time slot.';
  }

  // 3. Date cannot be in the future
  if (!date) {
    errors.date = 'Please select a date.';
  } else if (!isValidDateString(date)) {
    errors.date = 'Please enter a valid date.';
  } else if (date > todayLocal()) {
    errors.date = 'Date cannot be in the future.';
  }

  return {
    errors,
    isValid: Object.keys(errors).length === 0,
    data: { date, slot, value: Number(value) },
  };
}