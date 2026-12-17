import { describe, test, expect, beforeAll, afterAll } from '@jest/globals';
import request from 'supertest';
import app from '../src/app.js';
import { pool } from '../src/db/pool.js';
import { resetDb, registerUser, authHeader } from './helpers.js';

let alice;
let bob;

const add = (token, body) =>
  request(app).post('/api/readings').set(authHeader(token)).send(body);

beforeAll(async () => {
  await resetDb();
  alice = await registerUser('alice@example.com', 'Alice');
  bob = await registerUser('bob@example.com', 'Bob');
});
afterAll(() => pool.end());

describe('Readings API: validation rules', () => {
  test('requires login', async () => {
    const res = await request(app).get('/api/readings');
    expect(res.status).toBe(401);
  });

  test('adds a valid reading', async () => {
    const res = await add(alice.token, { date: '2026-12-10', slot: 'MORNING', value: 110 });
    expect(res.status).toBe(201);
    expect(res.body.reading).toMatchObject({ date: '2026-12-10', slot: 'MORNING', value: 110 });
  });

  test('rule 1: value is required', async () => {
    const res = await add(alice.token, { date: '2026-12-10', slot: 'AFTER_LUNCH', value: '' });
    expect(res.status).toBe(400);
    expect(res.body.errors.value).toBe('Please enter a glucose value.');
  });

  test('rule 2: value must be a whole number between 40 and 600', async () => {
    for (const value of [39, 601, 110.5]) {
      const res = await add(alice.token, { date: '2026-12-10', slot: 'AFTER_LUNCH', value });
      expect(res.status).toBe(400);
      expect(res.body.errors.value).toBe('Value must be between 40 and 600 mg/dl.');
    }
  });

  test('rule 3: date cannot be in the future', async () => {
    const res = await add(alice.token, { date: '2999-01-01', slot: 'AFTER_LUNCH', value: 120 });
    expect(res.status).toBe(400);
    expect(res.body.errors.date).toBe('Date cannot be in the future.');
  });

  test('rule 4: only one reading per slot per day', async () => {
    const res = await add(alice.token, { date: '2026-12-10', slot: 'MORNING', value: 100 });
    expect(res.status).toBe(409);
    expect(res.body.errors.slot).toBe(
      'You already have a Morning (fasting) reading for this date.'
    );
  });

  test('uses the right wording for "After" slots', async () => {
    await add(alice.token, { date: '2026-12-10', slot: 'AFTER_LUNCH', value: 140 });
    const res = await add(alice.token, { date: '2026-12-10', slot: 'AFTER_LUNCH', value: 150 });
    expect(res.body.errors.slot).toBe('You already have an After lunch reading for this date.');
  });

  test('rule 5: allows 4 readings in a day and no more', async () => {
    await add(alice.token, { date: '2026-12-10', slot: 'AFTER_BREAKFAST', value: 150 });
    const fourth = await add(alice.token, { date: '2026-12-10', slot: 'AFTER_DINNER', value: 130 });
    expect(fourth.status).toBe(201);

    const fifth = await add(alice.token, { date: '2026-12-10', slot: 'MORNING', value: 90 });
    expect(fifth.status).toBe(409);

    const list = await request(app)
      .get('/api/readings?date=2026-12-10')
      .set(authHeader(alice.token));
    expect(list.body.total).toBe(4);
  });
});

describe('Readings API: edit, delete, privacy and pagination', () => {
  test('edits a reading without clashing with itself', async () => {
    const created = await add(alice.token, { date: '2026-12-11', slot: 'MORNING', value: 100 });
    const id = created.body.reading.id;

    const res = await request(app)
      .put(`/api/readings/${id}`)
      .set(authHeader(alice.token))
      .send({ date: '2026-12-11', slot: 'MORNING', value: 120 });

    expect(res.status).toBe(200);
    expect(res.body.reading.value).toBe(120);
  });

  test('cannot edit into a slot that is already taken', async () => {
    const created = await add(alice.token, { date: '2026-12-12', slot: 'AFTER_LUNCH', value: 130 });
    await add(alice.token, { date: '2026-12-12', slot: 'MORNING', value: 100 });

    const res = await request(app)
      .put(`/api/readings/${created.body.reading.id}`)
      .set(authHeader(alice.token))
      .send({ date: '2026-12-12', slot: 'MORNING', value: 130 });

    expect(res.status).toBe(409);
  });

  test('deletes a reading', async () => {
    const created = await add(alice.token, { date: '2026-12-13', slot: 'MORNING', value: 100 });
    const id = created.body.reading.id;

    const res = await request(app).delete(`/api/readings/${id}`).set(authHeader(alice.token));
    expect(res.status).toBe(200);

    const again = await request(app).delete(`/api/readings/${id}`).set(authHeader(alice.token));
    expect(again.status).toBe(404);
  });

  test('a user cannot see, edit or delete another user\'s readings', async () => {
    const created = await add(alice.token, { date: '2026-12-09', slot: 'MORNING', value: 100 });
    const id = created.body.reading.id;

    const list = await request(app).get('/api/readings').set(authHeader(bob.token));
    expect(list.body.total).toBe(0);

    const edit = await request(app)
      .put(`/api/readings/${id}`)
      .set(authHeader(bob.token))
      .send({ date: '2026-12-09', slot: 'MORNING', value: 200 });
    expect(edit.status).toBe(404);

    const del = await request(app).delete(`/api/readings/${id}`).set(authHeader(bob.token));
    expect(del.status).toBe(404);
  });

  test('paginates the list', async () => {
    const res = await request(app)
      .get('/api/readings?page=1&limit=2')
      .set(authHeader(alice.token));

    expect(res.body.readings).toHaveLength(2);
    expect(res.body.page).toBe(1);
    expect(res.body.totalPages).toBeGreaterThan(1);
  });
});