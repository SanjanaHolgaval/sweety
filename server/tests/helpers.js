import fs from 'fs';
import path from 'path';
import request from 'supertest';
import { pool } from '../src/db/pool.js';
import app from '../src/app.js';

const schema = fs.readFileSync(path.resolve('src/db/schema.sql'), 'utf8');

// Make sure the tables exist, then empty them
export async function resetDb() {
  await pool.query(schema);
  await pool.query('TRUNCATE users, readings RESTART IDENTITY CASCADE');
}

export async function registerUser(email = 'user@example.com', name = 'Test User') {
  const res = await request(app)
    .post('/api/auth/register')
    .send({ name, email, password: 'password123' });
  return { token: res.body.token, user: res.body.user };
}

export const authHeader = (token) => ({ Authorization: `Bearer ${token}` });

// Insert straight into the database (used to prepare report data quickly)
export async function insertReading(userId, date, slot, value) {
  await pool.query(
    'INSERT INTO readings (user_id, reading_date, slot, value) VALUES ($1, $2, $3, $4)',
    [userId, date, slot, value]
  );
}