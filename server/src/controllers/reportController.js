import { pool } from '../db/pool.js';
import { isValidDateString, todayLocal, getReportRanges } from '../utils/dates.js';

// Highest, lowest, average (1 decimal) and count, calculated by PostgreSQL.
// With no readings, count is 0 and the other values are null.
async function getStats(userId, from, to) {
  const { rows } = await pool.query(
    `SELECT COUNT(*)::int AS count,
            MAX(value)::int AS highest,
            MIN(value)::int AS lowest,
            ROUND(AVG(value), 1)::float8 AS average
     FROM readings
     WHERE user_id = $1 AND reading_date BETWEEN $2 AND $3`,
    [userId, from, to]
  );
  return rows[0];
}

async function getDayReadings(userId, date) {
  const { rows } = await pool.query(
    `SELECT id, slot, value FROM readings
     WHERE user_id = $1 AND reading_date = $2
     ORDER BY CASE slot
       WHEN 'MORNING' THEN 1
       WHEN 'AFTER_BREAKFAST' THEN 2
       WHEN 'AFTER_LUNCH' THEN 3
       ELSE 4
     END`,
    [userId, date]
  );
  return rows;
}

function readDate(req, res) {
  const date = req.query.date || todayLocal();
  if (!isValidDateString(date)) {
    res.status(400).json({ message: 'Please enter a valid date.' });
    return null;
  }
  if (date > todayLocal()) {
    res.status(400).json({ message: 'Date cannot be in the future.' });
    return null;
  }
  return date;
}

function makeReportHandler(type, includeReadings = false) {
  return async (req, res) => {
    const date = readDate(req, res);
    if (!date) return;

    const { from, to } = getReportRanges(date)[type];
    const stats = await getStats(req.user.id, from, to);
    const report = { type, date, from, to, ...stats };

    if (includeReadings) {
      report.readings = await getDayReadings(req.user.id, date);
    }
    res.json({ report });
  };
}

// Readings from the 1st of the month up to the selected date, for the line chart
export async function monthSeries(req, res) {
  const date = readDate(req, res);
  if (!date) return;

  const { from, to } = getReportRanges(date).monthToDate;
  const { rows } = await pool.query(
    `SELECT to_char(reading_date, 'YYYY-MM-DD') AS date, slot, value
     FROM readings
     WHERE user_id = $1 AND reading_date BETWEEN $2 AND $3
     ORDER BY reading_date`,
    [req.user.id, from, to]
  );
  res.json({ from, to, readings: rows });
}

export const dailyReport = makeReportHandler('daily', true);
export const monthToDateReport = makeReportHandler('monthToDate');
export const monthlyReport = makeReportHandler('monthly');