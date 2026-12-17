import { describe, test, expect, beforeAll, afterAll } from '@jest/globals';
import request from 'supertest';
import app from '../src/app.js';
import { pool } from '../src/db/pool.js';
import { resetDb, registerUser, authHeader } from './helpers.js';

beforeAll(resetDb);
afterAll(() => pool.end());

describe('Auth API', () => {
  test('registers a user and never returns the password', async () => {
    const res = await request(app)
      .post('/api/auth/register')
      .send({ name: 'Sanjana', email: 'sanjana@example.com', password: 'password123' });

    expect(res.status).toBe(201);
    expect(res.body.token).toBeTruthy();
    expect(res.body.user.email).toBe('sanjana@example.com');
    expect(JSON.stringify(res.body)).not.toContain('password');
  });

  test('stores the password as a bcrypt hash', async () => {
    const { rows } = await pool.query(
      "SELECT password_hash FROM users WHERE email = 'sanjana@example.com'"
    );
    expect(rows[0].password_hash).not.toBe('password123');
    expect(rows[0].password_hash).toMatch(/^\$2[aby]\$/);
  });

  test('rejects a duplicate email', async () => {
    const res = await request(app)
      .post('/api/auth/register')
      .send({ name: 'Other', email: 'sanjana@example.com', password: 'password123' });

    expect(res.status).toBe(409);
    expect(res.body.errors.email).toBe('An account with this email already exists.');
  });

  test('rejects a short password', async () => {
    const res = await request(app)
      .post('/api/auth/register')
      .send({ name: 'Short', email: 'short@example.com', password: '123' });

    expect(res.status).toBe(400);
    expect(res.body.errors.password).toBe('Password must be at least 8 characters.');
  });

  test('logs in with the right password', async () => {
    const res = await request(app)
      .post('/api/auth/login')
      .send({ email: 'sanjana@example.com', password: 'password123' });

    expect(res.status).toBe(200);
    expect(res.body.token).toBeTruthy();
  });

  test('rejects a wrong password with a generic message', async () => {
    const res = await request(app)
      .post('/api/auth/login')
      .send({ email: 'sanjana@example.com', password: 'wrongpass1' });

    expect(res.status).toBe(401);
    expect(res.body.message).toBe('Incorrect email or password.');
  });

  test('protects /me without a token and allows it with one', async () => {
    const denied = await request(app).get('/api/auth/me');
    expect(denied.status).toBe(401);

    const { token } = await registerUser('me@example.com');
    const ok = await request(app).get('/api/auth/me').set(authHeader(token));
    expect(ok.status).toBe(200);
    expect(ok.body.user.email).toBe('me@example.com');
  });
});