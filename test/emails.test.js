import test from 'node:test';
import assert from 'node:assert/strict';
import {
  bookingConfirmed, depositRefunded, paymentReminder, requestAnswered, returnReminder,
} from '../lib/emails.js';
import { cancellationRefund } from '../lib/requests.js';

const b = {
  id: 7, name: '<b>Ahmad</b> Fauzi', suit: { name: 'Navy Classic', photo: '/photos/suits/navy.jpg' },
  sizes: [{ kind: 'jacket', size: '50' }, { kind: 'trousers', size: '34' }],
  event_date: '2027-03-20', pickup_date: '2027-03-19', return_date: '2027-03-21',
  fulfillment: 'pickup', collection: false, address: '', rental_total: 325000, deposit_total: 300000, fees: 0,
  payment: { type: 'qris' }, hold_expires_at: '2027-03-01T07:30:00Z',
};

const all = [
  bookingConfirmed(b),
  paymentReminder(b),
  requestAnswered(b, { kind: 'date', new_event_date: '2027-03-27' }, 'approved'),
  requestAnswered(b, { kind: 'date', new_event_date: '2027-03-27' }, 'declined', 'Ukuran <50> habis'),
  requestAnswered(b, { kind: 'cancel', refund: cancellationRefund(b, '2027-03-17') }, 'approved'),
  requestAnswered(b, { kind: 'cancel' }, 'declined'),
  returnReminder(b),
  depositRefunded(b, [{ label: 'Cuci khusus', amount: 50000 }]),
];

test('every email has a subject, a preheader, HTML and plain text', () => {
  for (const email of all) {
    assert.ok(email.subject && email.preheader);
    assert.match(email.html, /^<!DOCTYPE html>/);
    assert.doesNotMatch(email.text, /<(table|td|tr|p|a|div|span|h1)[ >]/);
  }
});

test('customer text is escaped in the HTML', () => {
  for (const email of all) assert.doesNotMatch(email.html, /<b>Ahmad|<50>/);
  assert.match(all[0].html, /&lt;b&gt;Ahmad/);
});

test('amounts follow the rules', () => {
  assert.match(all[0].text, /Total dibayar: Rp\s625\.000/);
  assert.match(all[4].text, /Dikembalikan: Rp\s463\.000/); // half the rental, full deposit
  assert.match(all[7].text, /Cuci khusus: − Rp\s50\.000/);
  assert.match(all[7].subject, /Rp\s250\.000/);
});
