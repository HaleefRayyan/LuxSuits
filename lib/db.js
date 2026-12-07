import { neon } from '@neondatabase/serverless';

// Usage: const rows = await sql`SELECT ... WHERE id = ${id}` (parameterized).
// Connects on first use so builds do not need a database.
export async function sql(strings, ...values) {
  const store = globalThis; // survives hot reloads
  if (process.env.DATABASE_URL) {
    store.luxsuitsNeon ??= neon(process.env.DATABASE_URL);
    return store.luxsuitsNeon(strings, ...values);
  }
  if (process.env.NODE_ENV !== 'production') {
    // Development without Neon: in-memory Postgres with the sample catalog.
    const { getLocalDatabase } = await import('./local-db.js');
    const db = await getLocalDatabase();
    const text = strings.reduce((out, s, i) => `${out}$${i}${s}`);
    return (await db.query(text, values)).rows;
  }
  throw new Error('DATABASE_URL is not set');
}
