import { describe, test, expect, beforeAll, afterAll } from '@jest/globals';
import request from 'supertest';
import app from '../src/app.js';
import { pool } from '../src/db/pool.js';
import { resetDb, registerUser, authHeader, insertReading } from './helpers.js';

let alice;
let bob;

const getReport = (token, type, date) =>
  request(app).get(`/api/reports/${type}?date=${date}`).set(authHeader(token));

beforeAll(async () => {
  await resetDb();
  alice = await registerUser('alice@example.com', 'Alice');
  bob = await registerUser('bob@example.com', 'Bob');

  // 15 Dec: four readings. 14 Dec: one low reading. November: three readings.
  await insertReading(alice.user.id, '2026-12-15', 'MORNING', 110);
  await insertReading(alice.user.id, '2026-12-15', 'AFTER_BREAKFAST', 160);
  await insertReading(alice.user.id, '2026-12-15', 'AFTER_LUNCH', 140);
  await insertReading(alice.user.id, '2026-12-15', 'AFTER_DINNER', 130);
  await insertReading(alice.user.id, '2026-12-14', 'MORNING', 40);
  await insertReading(alice.user.id, '2026-11-10', 'MORNING', 100);
  await insertReading(alice.user.id, '2026-11-10', 'AFTER_LUNCH', 180);
  await insertReading(alice.user.id, '2026-11-20', 'MORNING', 90);

  // Bob's data must never leak into Alice's reports
  await insertReading(bob.user.id, '2026-12-15', 'MORNING', 500);
});
afterAll(() => pool.end());

describe('Reports API', () => {
  test('requires login', async () => {
    const res = await request(app).get('/api/reports/daily?date=2026-12-15');
    expect(res.status).toBe(401);
  });

  test('daily report: stats and the list of readings', async () => {
    const res = await getReport(alice.token, 'daily', '2026-12-15');
    const { report } = res.body;

    expect(res.status).toBe(200);
    expect(report).toMatchObject({ count: 4, highest: 160, lowest: 110, average: 135 });
    expect(report.readings.map((r) => r.slot)).toEqual([
      'MORNING',
      'AFTER_BREAKFAST',
      'AFTER_LUNCH',
      'AFTER_DINNER',
    ]);
  });

  test('month-to-date covers the 1st up to the selected date', async () => {
    const { report } = (await getReport(alice.token, 'month-to-date', '2026-12-15')).body;

    expect(report.from).toBe('2026-12-01');
    expect(report.to).toBe('2026-12-15');
    expect(report).toMatchObject({ count: 5, highest: 160, lowest: 40, average: 116 });
  });

  test('monthly covers the whole previous month, average rounded to 1 decimal', async () => {
    const { report } = (await getReport(alice.token, 'monthly', '2026-12-15')).body;

    expect(report.from).toBe('2026-11-01');
    expect(report.to).toBe('2026-11-30');
    expect(report).toMatchObject({ count: 3, highest: 180, lowest: 90, average: 123.3 });
  });

  test('returns count 0 and nulls when there are no readings', async () => {
    const { report } = (await getReport(alice.token, 'monthly', '2026-01-10')).body;

    expect(report.from).toBe('2025-12-01');
    expect(report.to).toBe('2025-12-31');
    expect(report).toMatchObject({ count: 0, highest: null, lowest: null, average: null });
  });

  test('rejects a future date', async () => {
    const res = await getReport(alice.token, 'daily', '2999-01-01');
    expect(res.status).toBe(400);
    expect(res.body.message).toBe('Date cannot be in the future.');
  });

  test('only counts the logged-in user\'s readings', async () => {
    const { report } = (await getReport(bob.token, 'daily', '2026-12-15')).body;
    expect(report).toMatchObject({ count: 1, highest: 500, lowest: 500 });
  });
});