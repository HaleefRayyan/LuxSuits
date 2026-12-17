import test from 'node:test';
import assert from 'node:assert/strict';
import { freeDates, listBookings } from '../lib/admin.js';
import { sql } from '../lib/db.js';
import { addDays, today } from '../lib/dates.js';
import { cancellationRefund, isFree } from '../lib/requests.js';

const booking = { rental_total: 450000, deposit_total: 500000, fees: 70000, event_date: '2027-03-20' };

test('a cancellation 7 or more days out pays everything back', () => {
  const refund = cancellationRefund(booking, '2027-03-13');
  assert.equal(refund.early, true);
  assert.equal(refund.total, 1020000);
  assert.equal(refund.kept, 0);
});

test('a late cancellation keeps half the rental, never the deposit or fees', () => {
  const refund = cancellationRefund(booking, '2027-03-14');
  assert.equal(refund.early, false);
  assert.equal(refund.rental, 225000);
  assert.equal(refund.kept, 225000);
  assert.equal(refund.total, 225000 + 70000 + 500000);
  assert.equal(isFree('2027-03-20', '2027-03-14'), false);
});

test('a new date counts the booking itself as free, and other bookings as taken', async () => {
  const [kevin] = await listBookings({ q: 'Kevin Santoso' }); // sample booking with a date request
  assert.equal(kevin.request_kind, 'date');
  assert.deepEqual(await freeDates(kevin.id, kevin.event_date, kevin.event_date), [kevin.event_date]);

  // Another customer takes every garment in Kevin's sizes for one far date.
  const date = addDays(today(), 200);
  const [customer] = await sql`INSERT INTO customers (name, email, phone) VALUES ('Tes', 'tes@example.com', '0812 0000 0000') RETURNING id`;
  const [other] = await sql`
    INSERT INTO bookings (customer_id, hold_expires_at, pickup_date, event_date, return_date, rental_total, deposit_total)
    VALUES (${customer.id}, now() + interval '1 hour', ${date}::date - 1, ${date}::date, ${date}::date + 1, 1, 1) RETURNING id`;
  await sql`
    INSERT INTO booking_items (booking_id, garment_id, blocked)
    SELECT ${other.id}, g.id, rental_block(${date}::date)
    FROM booking_items mine JOIN garments want ON want.id = mine.garment_id
    JOIN garments g ON g.suit_id = want.suit_id AND g.kind = want.kind AND g.size = want.size
    WHERE mine.booking_id = ${kevin.id}`;

  const around = await freeDates(kevin.id, addDays(date, -1), addDays(date, 1));
  assert.ok(!around.includes(date));
  assert.ok(!around.includes(addDays(date, -1))); // blocks overlap around the event too
  assert.ok((await freeDates(kevin.id, addDays(date, 10), addDays(date, 10))).length === 1);
});

test('a taken date suggests the nearest free dates, and the shop must still approve', async () => {
  const { checkNewDate, sendRequest } = await import('../app/(site)/cek-pesanan/actions.js');
  const { bookingCode } = await import('../lib/admin-labels.js');
  const [hendra] = await listBookings({ q: 'Hendra Kusuma' }); // confirmed, 9 days out
  const login = { code: bookingCode(hendra.id), phone: '0811 9999 6620' };
  const date = addDays(today(), 40);
  const [customer] = await sql`INSERT INTO customers (name, email, phone) VALUES ('Tes', 'tes2@example.com', '0812 0000 0001') RETURNING id`;
  const [other] = await sql`
    INSERT INTO bookings (customer_id, hold_expires_at, pickup_date, event_date, return_date, rental_total, deposit_total)
    VALUES (${customer.id}, now() + interval '1 hour', ${date}::date - 1, ${date}::date, ${date}::date + 1, 1, 1) RETURNING id`;
  await sql`
    INSERT INTO booking_items (booking_id, garment_id, blocked)
    SELECT ${other.id}, g.id, rental_block(${date}::date)
    FROM booking_items mine JOIN garments want ON want.id = mine.garment_id
    JOIN garments g ON g.suit_id = want.suit_id AND g.kind = want.kind AND g.size = want.size
    WHERE mine.booking_id = ${hendra.id}`;

  const check = await checkNewDate({ ...login, date });
  assert.equal(check.available, false);
  // The other block covers date-1 to date+3 and Hendra's would reach a day
  // before his event, so the nearest free events are date-5 and date+5.
  assert.deepEqual(check.nearest, [addDays(date, -6), addDays(date, -5), addDays(date, 5)]);
  assert.match((await sendRequest({ ...login, kind: 'date', date })).error, /tidak tersedia/);
  assert.equal((await sendRequest({ ...login, kind: 'date', date: addDays(date, 5) })).request.new_event_date, addDays(date, 5));
  assert.equal((await checkNewDate({ ...login, phone: '0812 1111 2034', date })).error.slice(0, 10), 'Kode pesan');
});
