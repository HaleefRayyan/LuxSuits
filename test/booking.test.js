import test from 'node:test';
import assert from 'node:assert/strict';
import { priceLines, validateDelivery, validateDetails } from '../lib/booking.js';
import { readFilters, toQuery } from '../lib/options.js';
import { suggestSize } from '../lib/sizing.js';

test('details are validated', () => {
  assert.deepEqual(validateDetails({ name: 'A', phone: '0812 3456-7890', email: 'a@b.co' }), {});
  assert.deepEqual(validateDetails({ name: 'A', phone: '+6281234567890', email: 'a@b.co' }), {});
  assert.deepEqual(Object.keys(validateDetails({ name: ' ', phone: '123', email: 'a' })), ['name', 'phone', 'email']);
});

test('delivery needs an address in the area; pickup does not', () => {
  assert.deepEqual(validateDelivery({ method: 'pickup' }), {});
  assert.deepEqual(Object.keys(validateDelivery({ method: 'delivery', area: 'out', address: '' })), ['area', 'address']);
});

test('totals include deposit, and collection only with delivery', () => {
  const suit = { rental_price: 100, deposit: 50 };
  assert.equal(priceLines(suit, { method: 'pickup', collection: true }).total, 150);
  assert.equal(priceLines(suit, { method: 'delivery', collection: true }).total, 150 + 70000);
});

test('sizes are suggested only within range', () => {
  assert.deepEqual(suggestSize({ height: 170, weight: 70, waist: 31 }), { jacket: '48', trousers: '32' });
  assert.equal(suggestSize({ height: 170, weight: 300 }), null);
  assert.equal(suggestSize({ height: 170, weight: 70, waist: 0 }).trousers, undefined);
});

test('unknown filters are ignored', () => {
  assert.deepEqual(readFilters({ size: ['48'], occasion: 'toString', color: 'x', view: 'rak' }), {
    size: undefined, occasion: undefined, color: undefined, view: 'rak',
  });
  assert.equal(toQuery({ a: undefined, b: '' }), '');
});
