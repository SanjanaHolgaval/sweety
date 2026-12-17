import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { pool } from '../db/pool.js';
import {
  registerSchema,
  loginSchema,
  formatErrors,
} from '../validators/authValidator.js';

function createToken(userId) {
  return jwt.sign({ id: userId }, process.env.JWT_SECRET, {
    expiresIn: process.env.JWT_EXPIRES_IN || '7d',
  });
}

export async function register(req, res) {
  const result = registerSchema.safeParse(req.body);
  if (!result.success) {
    return res
      .status(400)
      .json({ message: 'Please fix the errors below.', errors: formatErrors(result.error) });
  }

  const { name, email, password } = result.data;

  const existing = await pool.query('SELECT id FROM users WHERE email = $1', [email]);
  if (existing.rows.length > 0) {
    return res.status(409).json({
      message: 'An account with this email already exists.',
      errors: { email: 'An account with this email already exists.' },
    });
  }

  const passwordHash = await bcrypt.hash(password, 10);

  const inserted = await pool.query(
    `INSERT INTO users (name, email, password_hash)
     VALUES ($1, $2, $3)
     RETURNING id, name, email`,
    [name, email, passwordHash]
  );

  const user = inserted.rows[0];
  res.status(201).json({ token: createToken(user.id), user });
}

export async function login(req, res) {
  const result = loginSchema.safeParse(req.body);
  if (!result.success) {
    return res
      .status(400)
      .json({ message: 'Please fix the errors below.', errors: formatErrors(result.error) });
  }

  const { email, password } = result.data;

  const found = await pool.query(
    'SELECT id, name, email, password_hash FROM users WHERE email = $1',
    [email]
  );
  const user = found.rows[0];

  // Same message for "no such email" and "wrong password", so nobody can guess which emails exist
  const isValid = user && (await bcrypt.compare(password, user.password_hash));
  if (!isValid) {
    return res.status(401).json({ message: 'Incorrect email or password.' });
  }

  res.json({
    token: createToken(user.id),
    user: { id: user.id, name: user.name, email: user.email },
  });
}

export async function me(req, res) {
  const found = await pool.query('SELECT id, name, email FROM users WHERE id = $1', [
    req.user.id,
  ]);
  if (found.rows.length === 0) {
    return res.status(401).json({ message: 'Account not found. Please log in again.' });
  }
  res.json({ user: found.rows[0] });
}