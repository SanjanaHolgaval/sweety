import 'dotenv/config';
import bcrypt from 'bcryptjs';
import { pool } from './src/db/pool.js';

const DEMO = { name: 'Demo User', email: 'demo@sweety.app', password: 'Demo@1234' };
const SLOTS = ['MORNING', 'AFTER_BREAKFAST', 'AFTER_LUNCH', 'AFTER_DINNER'];

// Typical values per slot: fasting is lowest, after meals are higher
const BASE = { MORNING: 105, AFTER_BREAKFAST: 150, AFTER_LUNCH: 145, AFTER_DINNER: 140 };

const pad = (n) => String(n).padStart(2, '0');
const fmt = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;

// Same number every run (no randomness), so the demo data never changes
function valueFor(dayIndex, slot) {
  const wobble = ((dayIndex * 7 + SLOTS.indexOf(slot) * 13) % 41) - 20; // -20 to +20
  return BASE[slot] + wobble;
}

try {
  const hash = await bcrypt.hash(DEMO.password, 10);

  // Re-running replaces the demo user (their readings are deleted by CASCADE)
  await pool.query('DELETE FROM users WHERE email = $1', [DEMO.email]);
  const { rows } = await pool.query(
    'INSERT INTO users (name, email, password_hash) VALUES ($1, $2, $3) RETURNING id',
    [DEMO.name, DEMO.email, hash]
  );
  const userId = rows[0].id;

  // Last 60 days up to today: gives data for daily, month-to-date and previous-month reports
  let count = 0;
  const today = new Date();
  for (let i = 0; i < 60; i++) {
    const day = new Date(today.getFullYear(), today.getMonth(), today.getDate() - i);
    if (i > 0 && i % 9 === 0) continue; // skip a day now and then, like a real person

    // Most days have 4 readings; every 5th day has only 2 (the first two slots)
    const slots = i % 5 === 4 ? SLOTS.slice(0, 2) : SLOTS;
    for (const slot of slots) {
      await pool.query(
        'INSERT INTO readings (user_id, reading_date, slot, value) VALUES ($1, $2, $3, $4)',
        [userId, fmt(day), slot, valueFor(i, slot)]
      );
      count++;
    }
  }

  console.log(`Seeded ${DEMO.email} (password: ${DEMO.password}) with ${count} readings.`);
} catch (err) {
  console.error('Seeding failed:', err.message);
  process.exitCode = 1;
} finally {
  await pool.end();
}