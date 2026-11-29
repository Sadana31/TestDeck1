import pg from 'pg';
import { readFile } from 'node:fs/promises';

const pool = new pg.Pool({
  connectionString: process.env.DATABASE_URL || 'postgres://testdeck:testdeck@localhost:5432/testdeck',
});

export const query = (sql, params) => pool.query(sql, params);
export const migrate = async () =>
  pool.query(await readFile(new URL('../../db/schema.sql', import.meta.url), 'utf8'));
