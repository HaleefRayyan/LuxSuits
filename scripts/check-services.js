// Checks each Neon service end to end: npm run check:services
import Anthropic from '@anthropic-ai/sdk';
import { ask, MODEL } from '../lib/ai.js';
import { sql } from '../lib/db.js';
import { deleteFile, fileUrl, putFile, readFile } from '../lib/storage.js';

if (!process.env.DATABASE_URL) throw new Error('DATABASE_URL is not set; run through npm so .env.local loads');

let failed = false;
async function check(name, run) {
  try {
    console.log(`PASS ${name}: ${await run()}`);
  } catch (error) {
    failed = true;
    const detail = error instanceof Anthropic.APIError ? `${error.status} ${error.message}` : error.message;
    console.log(`FAIL ${name}: ${detail}`);
  }
}

await check('Postgres', async () => {
  const [{ suits, branch }] = await sql`
    SELECT (SELECT count(*) FROM suits WHERE published)::int AS suits, current_database() AS branch`;
  const [{ blocked }] = await sql`SELECT rental_block('2027-05-10') AS blocked`;
  return `${suits} published suits in ${branch}; rental block for 10 May 2027 is ${blocked}`;
});

await check('Object Storage', async () => {
  const key = `checks/${Date.now()}.txt`;
  const text = `LuxSuits check ${new Date().toISOString()}`;
  await putFile(key, text, 'text/plain');
  try {
    if ((await readFile(key)).toString() !== text) throw new Error('read back different content');
    const response = await fetch(await fileUrl(key, 60));
    if (!response.ok || (await response.text()) !== text) throw new Error(`signed link returned ${response.status}`);
  } finally {
    await deleteFile(key);
  }
  return `wrote, read, opened by signed link and deleted ${key}`;
});

await check('AI Gateway', async () => `${MODEL} replied "${(await ask('Reply with just the word OK.', { maxTokens: 64 })).trim()}"`);

process.exit(failed ? 1 : 0);
