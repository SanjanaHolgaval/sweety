import { pool } from '../db/pool.js';
import { SLOTS, MAX_READINGS_PER_DAY } from '../constants.js';
import { validateReading } from '../validators/readingValidator.js';
import { isValidDateString } from '../utils/dates.js';

// to_char gives a plain "2026-12-15" text. Without it, pg turns dates into
// JavaScript Date objects and the day can shift by one in some timezones.
const READING_COLUMNS = `id, to_char(reading_date, 'YYYY-MM-DD') AS date, slot, value`;

function sendError(res, status, field, message) {
  return res.status(status).json({ message, errors: { [field]: message } });
}

// Rules 4 and 5. excludeId lets an edit ignore the reading being edited.
async function findDayConflict(userId, date, slot, excludeId = null) {
  const { rows } = await pool.query(
    `SELECT slot FROM readings
     WHERE user_id = $1 AND reading_date = $2
       AND ($3::int IS NULL OR id <> $3::int)`,
    [userId, date, excludeId]
  );

  if (rows.some((row) => row.slot === slot)) {
    return {
      field: 'slot',
      message: `You already have ${SLOTS[slot].phrase} reading for this date.`,
    };
  }
  if (rows.length >= MAX_READINGS_PER_DAY) {
    return { field: 'date', message: 'You can add only 4 readings per day.' };
  }
  return null;
}

export async function listReadings(req, res) {
  const page = Math.max(parseInt(req.query.page, 10) || 1, 1);
  const limit = Math.min(Math.max(parseInt(req.query.limit, 10) || 20, 1), 100);
  const { date } = req.query;

  const params = [req.user.id];
  let where = 'user_id = $1';

  if (date) {
    if (!isValidDateString(date)) {
      return sendError(res, 400, 'date', 'Please enter a valid date.');
    }
    params.push(date);
    where += ` AND reading_date = $${params.length}`;
  }

  const countResult = await pool.query(
    `SELECT COUNT(*)::int AS total FROM readings WHERE ${where}`,
    params
  );
  const total = countResult.rows[0].total;

  const { rows } = await pool.query(
    `SELECT ${READING_COLUMNS} FROM readings
     WHERE ${where}
     ORDER BY reading_date DESC,
       CASE slot
         WHEN 'MORNING' THEN 1
         WHEN 'AFTER_BREAKFAST' THEN 2
         WHEN 'AFTER_LUNCH' THEN 3
         ELSE 4
       END
     LIMIT $${params.length + 1} OFFSET $${params.length + 2}`,
    [...params, limit, (page - 1) * limit]
  );

  res.json({
    readings: rows,
    page,
    limit,
    total,
    totalPages: Math.max(Math.ceil(total / limit), 1),
  });
}

export async function createReading(req, res) {
  const { errors, isValid, data } = validateReading(req.body);
  if (!isValid) {
    return res.status(400).json({ message: 'Please fix the errors below.', errors });
  }

  const conflict = await findDayConflict(req.user.id, data.date, data.slot);
  if (conflict) return sendError(res, 409, conflict.field, conflict.message);

  try {
    const { rows } = await pool.query(
      `INSERT INTO readings (user_id, reading_date, slot, value)
       VALUES ($1, $2, $3, $4)
       RETURNING ${READING_COLUMNS}`,
      [req.user.id, data.date, data.slot, data.value]
    );
    res.status(201).json({ reading: rows[0] });
  } catch (err) {
    // Database safety net: two requests at the same moment for the same slot
    if (err.code === '23505') {
      return sendError(res, 409, 'slot', `You already have ${SLOTS[data.slot].phrase} reading for this date.`);
    }
    throw err;
  }
}

export async function updateReading(req, res) {
  const id = Number(req.params.id);
  if (!Number.isInteger(id)) {
    return res.status(404).json({ message: 'Reading not found.' });
  }

  const existing = await pool.query(
    'SELECT id FROM readings WHERE id = $1 AND user_id = $2',
    [id, req.user.id]
  );
  if (existing.rows.length === 0) {
    return res.status(404).json({ message: 'Reading not found.' });
  }

  const { errors, isValid, data } = validateReading(req.body);
  if (!isValid) {
    return res.status(400).json({ message: 'Please fix the errors below.', errors });
  }

  const conflict = await findDayConflict(req.user.id, data.date, data.slot, id);
  if (conflict) return sendError(res, 409, conflict.field, conflict.message);

  try {
    const { rows } = await pool.query(
      `UPDATE readings
       SET reading_date = $1, slot = $2, value = $3
       WHERE id = $4 AND user_id = $5
       RETURNING ${READING_COLUMNS}`,
      [data.date, data.slot, data.value, id, req.user.id]
    );
    res.json({ reading: rows[0] });
  } catch (err) {
    if (err.code === '23505') {
      return sendError(res, 409, 'slot', `You already have ${SLOTS[data.slot].phrase} reading for this date.`);
    }
    throw err;
  }
}

export async function deleteReading(req, res) {
  const id = Number(req.params.id);
  if (!Number.isInteger(id)) {
    return res.status(404).json({ message: 'Reading not found.' });
  }

  const result = await pool.query(
    'DELETE FROM readings WHERE id = $1 AND user_id = $2',
    [id, req.user.id]
  );
  if (result.rowCount === 0) {
    return res.status(404).json({ message: 'Reading not found.' });
  }
  res.json({ message: 'Reading deleted.' });
}