// Today's date as YYYY-MM-DD in the server's local time (not UTC)
export function todayLocal() {
  const d = new Date();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${d.getFullYear()}-${month}-${day}`;
}

// True only for real dates like 2026-12-15 (rejects 2026-02-31)
export function isValidDateString(value) {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const [y, m, d] = value.split('-').map(Number);
  const date = new Date(Date.UTC(y, m - 1, d));
  return (
    date.getUTCFullYear() === y &&
    date.getUTCMonth() === m - 1 &&
    date.getUTCDate() === d
  );
}

const pad = (n) => String(n).padStart(2, '0');

// Returns the three date ranges for a selected date (YYYY-MM-DD)
export function getReportRanges(date) {
  const [y, m] = date.split('-').map(Number);

  const monthStart = `${y}-${pad(m)}-01`;

  const prevYear = m === 1 ? y - 1 : y;
  const prevMonth = m === 1 ? 12 : m - 1;
  // Day 0 of a month is the last day of the month before it
  const prevLastDay = new Date(Date.UTC(y, m - 1, 0)).getUTCDate();

  return {
    daily: { from: date, to: date },
    monthToDate: { from: monthStart, to: date },
    monthly: {
      from: `${prevYear}-${pad(prevMonth)}-01`,
      to: `${prevYear}-${pad(prevMonth)}-${pad(prevLastDay)}`,
    },
  };
}