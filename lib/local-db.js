import { readFile, readdir, stat } from 'node:fs/promises';
import { join } from 'node:path';

async function createLocalDatabase() {
  const { PGlite } = await import('@electric-sql/pglite');
  const { btree_gist } = await import('@electric-sql/pglite/contrib/btree_gist');
  const dir = join(process.cwd(), 'db');
  const db = await PGlite.create({ extensions: { btree_gist } });
  const files = (await readdir(join(dir, 'migrations'))).filter((f) => f.endsWith('.sql')).sort();
  for (const file of files) await db.exec(await readFile(join(dir, 'migrations', file), 'utf8'));
  await db.exec(await readFile(join(dir, 'seed.sql'), 'utf8'));
  return db;
}

// Kept across hot reloads; rebuilt when the sample catalog changes.
export async function getLocalDatabase() {
  const { mtimeMs } = await stat(join(process.cwd(), 'db', 'seed.sql'));
  if (globalThis.luxsuitsLocal?.mtimeMs !== mtimeMs) {
    globalThis.luxsuitsLocal = { mtimeMs, db: createLocalDatabase() };
  }
  return globalThis.luxsuitsLocal.db;
}
