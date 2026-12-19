import { DatabaseSync } from 'node:sqlite';
import { mkdirSync } from 'node:fs';
import path from 'node:path';
import { scryptSync, randomBytes, timingSafeEqual, createHash } from 'node:crypto';
const base = path.resolve(process.env.DATA_DIR || './private');
mkdirSync(base, { recursive: true });
export const db = new DatabaseSync(path.join(base, 'taranta.sqlite'));
db.exec(`PRAGMA journal_mode=WAL;
CREATE TABLE IF NOT EXISTS employees (emp_id TEXT PRIMARY KEY, name TEXT NOT NULL, salt TEXT NOT NULL, password_hash TEXT NOT NULL, active INTEGER NOT NULL DEFAULT 1);
CREATE TABLE IF NOT EXISTS sessions (token_hash TEXT PRIMARY KEY, emp_id TEXT NOT NULL REFERENCES employees(emp_id), created_at TEXT NOT NULL, expires_at INTEGER NOT NULL);
CREATE TABLE IF NOT EXISTS attendance (id INTEGER PRIMARY KEY AUTOINCREMENT, emp_id TEXT NOT NULL, type TEXT NOT NULL CHECK(type IN ('clock-in','clock-out')), occurred_at TEXT NOT NULL, session_id TEXT NOT NULL);
CREATE INDEX IF NOT EXISTS idx_attendance_emp ON attendance(emp_id,id);`);
export function hashPassword(password, salt = randomBytes(16).toString('hex')) {
  return { salt, hash: scryptSync(password, Buffer.from(salt, 'hex'), 64).toString('hex') };
}
export function verifyPassword(password, employee) {
  const computed = hashPassword(password, employee.salt).hash;
  return timingSafeEqual(Buffer.from(computed, 'hex'), Buffer.from(employee.password_hash, 'hex'));
}
export function hashToken(token) { return createHash('sha256').update(token).digest('hex'); }
