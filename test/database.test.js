import test, { beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { PGlite } from '@electric-sql/pglite';
import { btree_gist } from '@electric-sql/pglite/contrib/btree_gist';

const migration = await readFile(new URL('../db/migrations/001_init.sql', import.meta.url), 'utf8');
let db;

beforeEach(async () => {
  db = await PGlite.create({ extensions: { btree_gist } });
  await db.exec(migration);
  await db.exec(`
    INSERT INTO suits (slug, name, rental_price) VALUES ('navy', 'Navy', 500000);
    INSERT INTO garments (suit_id, code, kind, size) VALUES (1, 'J1', 'jacket', '40R');
    INSERT INTO customers (name, email, phone) VALUES ('Test', 't@example.com', '0');
  `);
});

async function book(orderId, blocked = '[2027-01-01,2027-01-06)') {
  return db.transaction(async (tx) => {
    const { rows } = await tx.query(`
      INSERT INTO bookings (customer_id, pickup_date, event_date, return_date, rental_total, deposit_total)
      VALUES (1, '2027-01-01', '2027-01-02', '2027-01-03', 500000, 0) RETURNING id`);
    const id = rows[0].id;
    await tx.query('INSERT INTO booking_items (booking_id, garment_id, blocked) VALUES ($1, 1, $2)', [id, blocked]);
    await tx.query('INSERT INTO payments (booking_id, order_id, amount) VALUES ($1, $2, 500000)', [id, orderId]);
    return id;
  });
}
const pay = async (orderId, status, amount = 500000) =>
  (await db.query("SELECT apply_payment_status($1, $2, $3, 't', 'qris') AS r", [orderId, status, amount])).rows[0].r;
const bookingStatus = async (id) =>
  (await db.query('SELECT status FROM bookings WHERE id = $1', [id])).rows[0].status;

test('a garment cannot be double booked, but adjacent dates work', async () => {
  await book('A');
  await assert.rejects(book('B', '[2027-01-05,2027-01-08)'), /no_double_booking/);
  await book('C', '[2027-01-06,2027-01-08)');
});

test('payment confirms the booking and repeats are ignored', async () => {
  const id = await book('A');
  assert.equal(await pay('A', 'pending'), 'applied');
  assert.equal(await pay('A', 'paid'), 'applied');
  assert.equal(await bookingStatus(id), 'confirmed');
  assert.equal(await pay('A', 'paid'), 'ignored');
  assert.equal(await pay('A', 'pending'), 'ignored');
  assert.equal(await pay('nope', 'paid'), 'unknown');
});

test('a failed payment releases the garment', async () => {
  const id = await book('A');
  await pay('A', 'failed');
  assert.equal(await bookingStatus(id), 'expired');
  await book('B');
});

test('an expired hold is released; late payment is restored only if still free', async () => {
  const a = await book('A');
  await db.exec("UPDATE bookings SET hold_expires_at = now() - interval '1 minute'; SELECT release_expired_holds()");
  assert.equal(await bookingStatus(a), 'expired');
  assert.equal(await pay('A', 'paid'), 'applied');
  assert.equal(await bookingStatus(a), 'confirmed');
});

test('a late payment for a garment booked by someone else needs review', async () => {
  const a = await book('A');
  await db.exec("UPDATE bookings SET hold_expires_at = now() - interval '1 minute'; SELECT release_expired_holds()");
  await book('B');
  assert.equal(await pay('A', 'paid'), 'needs_review');
  assert.equal(await bookingStatus(a), 'expired');
  const { rows } = await db.query("SELECT status, needs_review FROM payments WHERE order_id = 'A'");
  assert.deepEqual(rows[0], { status: 'paid', needs_review: true });
});

test('a wrong amount does not confirm the booking', async () => {
  const id = await book('A');
  assert.equal(await pay('A', 'paid', 1), 'needs_review');
  assert.equal(await bookingStatus(id), 'held');
});
