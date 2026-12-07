// Loads the sample catalog from db/seed.sql.
import { readFile } from 'node:fs/promises';
import { Pool } from '@neondatabase/serverless';

const connectionString = process.env.DATABASE_URL_UNPOOLED;
if (!connectionString) throw new Error('DATABASE_URL_UNPOOLED is not set');
const pool = new Pool({ connectionString });
await pool.query(await readFile(new URL('../db/seed.sql', import.meta.url), 'utf8'));
await pool.end();
console.log('Sample catalog loaded');
