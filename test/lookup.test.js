import test from 'node:test';
import assert from 'node:assert/strict';
import { listBookings } from '../lib/admin.js';
import { bookingCode } from '../lib/admin-labels.js';
import { findBooking, parseCode, phoneKey } from '../lib/lookup.js';

test('order codes are read in the forms customers type them', () => {
  assert.equal(parseCode('LX00012'), 12);
  assert.equal(parseCode(' lx-12 '), 12);
  assert.equal(parseCode('12'), 12);
  assert.equal(parseCode('LX12A'), null);
  assert.equal(parseCode(''), null);
});

test('phone numbers match with or without 0, +62 or spaces', () => {
  assert.equal(phoneKey('0812-3456 7890'), '81234567890');
  assert.equal(phoneKey('+62 812 3456 7890'), '81234567890');
  assert.equal(phoneKey('6281234567890'), '81234567890');
});

test('a booking is found only when code and phone both match', async () => {
  // Sample bookings in the local database (db/sample-bookings.sql).
  const { id } = (await listBookings({ q: 'Dimas Saputra' }))[0];
  const code = bookingCode(id);
  const booking = await findBooking(code, '+62 857-3333-1290');
  assert.equal(booking?.name, 'Dimas Saputra');
  assert.equal(booking.state, 'picked_up');
  assert.equal(booking.email, undefined); // only what the status page needs
  assert.equal(await findBooking(code, '0812 1111 2034'), null);
  assert.equal(await findBooking('LX99999', '0857 3333 1290'), null);
  assert.equal(await findBooking(code, '1290'), null);
});
