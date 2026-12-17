// Runs `next dev` on the in-memory sample database (catalog plus sample
// bookings) even when .env.local points at Neon. Extra arguments go to next,
// e.g. npm run dev:sample -- -p 3001.
import { spawn } from 'node:child_process';
import { createRequire } from 'node:module';

const next = createRequire(import.meta.url).resolve('next/dist/bin/next');
const child = spawn(process.execPath, [next, 'dev', ...process.argv.slice(2)], {
  stdio: 'inherit',
  env: { ...process.env, DATABASE_URL: '' }, // Next keeps an existing value, even an empty one
});
child.on('exit', (code) => process.exit(code ?? 0));
