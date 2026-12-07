// Runs each db/migrations/*.sql file once, in name order.
import { readFile, readdir } from 'node:fs/promises';
import { Pool } from '@neondatabase/serverless';

const connectionString = process.env.DATABASE_URL_UNPOOLED;
if (!connectionString) throw new Error('DATABASE_URL_UNPOOLED is not set');

const dir = new URL('../db/migrations/', import.meta.url);
const pool = new Pool({ connectionString });
const client = await pool.connect();
try {
  await client.query('CREATE TABLE IF NOT EXISTS migrations (name text PRIMARY KEY)');
  const { rows } = await client.query('SELECT name FROM migrations');
  const done = new Set(rows.map((row) => row.name));
  const files = (await readdir(dir)).filter((f) => f.endsWith('.sql')).sort();
  for (const name of files.filter((f) => !done.has(f))) {
    try {
      await client.query('BEGIN');
      await client.query(await readFile(new URL(name, dir), 'utf8'));
      await client.query('INSERT INTO migrations (name) VALUES ($1)', [name]);
      await client.query('COMMIT');
    } catch (error) {
      await client.query('ROLLBACK');
      throw error;
    }
    console.log(`Applied ${name}`);
  }
  console.log('Database is up to date');
} finally {
  client.release();
  await pool.end();
}
