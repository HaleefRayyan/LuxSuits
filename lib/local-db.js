import { readFile, readdir, stat } from 'node:fs/promises';
import { join } from 'node:path';

const dir = () => join(process.cwd(), 'db');
// Applied after the migrations, in this order. Sample bookings stay local.
const DATA = ['seed.sql', 'sample-bookings.sql'];

async function createLocalDatabase() {
  const { PGlite } = await import('@electric-sql/pglite');
  const { btree_gist } = await import('@electric-sql/pglite/contrib/btree_gist');
  const db = await PGlite.create({ extensions: { btree_gist } });
  const files = (await readdir(join(dir(), 'migrations'))).filter((f) => f.endsWith('.sql')).sort();
  for (const file of files) await db.exec(await readFile(join(dir(), 'migrations', file), 'utf8'));
  for (const file of DATA) await db.exec(await readFile(join(dir(), file), 'utf8'));
  return db;
}

// Kept across hot reloads; rebuilt when the sample data changes or a day
// passes, so sample dates stay relative to today.
export async function getLocalDatabase() {
  const times = await Promise.all(DATA.map(async (file) => (await stat(join(dir(), file))).mtimeMs));
  const key = `${times.join()}:${new Date().toDateString()}`;
  if (globalThis.luxsuitsLocal?.key !== key) {
    globalThis.luxsuitsLocal = { key, db: createLocalDatabase() };
  }
  return globalThis.luxsuitsLocal.db;
}
