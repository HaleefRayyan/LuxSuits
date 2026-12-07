import test from 'node:test';
import assert from 'node:assert/strict';
import { getSizes, getSuit, listSuits } from '../lib/catalog.js';
import { earliestEvent, parseEventDate } from '../lib/dates.js';
import { sql } from '../lib/db.js';

delete process.env.DATABASE_URL; // always use the local database

test('filters by occasion and size', async () => {
  assert.equal((await listSuits()).length, 8);
  assert.equal((await listSuits({ occasion: 'wisuda' })).length, 5);
  assert.equal((await listSuits({ size: '99' })).length, 0);
  assert.equal(await getSuit('nope'), null);
});

test('a booking blocks its size through the 2-day turnaround', async () => {
  const suit = await getSuit('navy');
  await sql`INSERT INTO customers (name, email, phone) VALUES ('T', 't@example.com', '0')`;
  const [booking] = await sql`
    INSERT INTO bookings (customer_id, status, pickup_date, event_date, return_date, rental_total, deposit_total)
    VALUES (1, 'confirmed', '2027-05-09', '2027-05-10', '2027-05-11', 1, 0) RETURNING id`;
  await sql`
    INSERT INTO booking_items (booking_id, garment_id, blocked)
    SELECT ${booking.id}::bigint, id, rental_block('2027-05-10') FROM garments
    WHERE suit_id = ${suit.id} AND kind = 'jacket' AND size = '48'`;
  const free = async (date) =>
    (await getSizes(suit.id, date)).find((s) => s.kind === 'jacket' && s.size === '48').free;

  assert.equal(await free('2027-05-10'), false);
  assert.equal(await free('2027-05-14'), false); // pickup would be the last cleaning day
  assert.equal(await free('2027-05-15'), true);

  const slugs = (await listSuits({ date: '2027-05-10', size: '48' })).map((s) => s.slug);
  assert.equal(slugs.length, 7);
  assert.ok(!slugs.includes('navy'));
  assert.equal((await listSuits({ date: '2027-05-10', size: '50' })).length, 8);

  await sql`UPDATE bookings SET status = 'held', hold_expires_at = now() - interval '1 minute'`;
  assert.equal(await free('2027-05-10'), true);
});

test('event dates are validated', () => {
  assert.deepEqual(parseEventDate('2027-01-05', '2027-01-01'), { date: '2027-01-05' });
  for (const bad of ['2027-02-30', 'x', ['2027-01-05'], '2026-12-31', '2029-01-01']) {
    assert.ok(parseEventDate(bad, '2027-01-01').error, String(bad));
  }
  assert.deepEqual(parseEventDate(undefined), {});
  // 18:00 UTC is already Dec 2 in Jakarta, plus 2 days.
  assert.equal(earliestEvent(new Date('2026-12-01T18:00:00Z')), '2026-12-04');
});
