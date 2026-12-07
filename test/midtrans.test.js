import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { createPayment, getPaymentStatus, isValidSignature, toPaymentStatus } from '../lib/midtrans.js';

process.env.MIDTRANS_SERVER_KEY = 'test-key';

test('signature must match the notification', () => {
  const n = { order_id: 'A', status_code: '200', gross_amount: '500000.00' };
  n.signature_key = createHash('sha512').update('A200500000.00test-key').digest('hex');
  assert.equal(isValidSignature(n), true);
  assert.equal(isValidSignature({ ...n, gross_amount: '1.00' }), false);
  assert.equal(isValidSignature({ ...n, signature_key: 'zz' }), false);
  assert.equal(isValidSignature(null), false);
});

test('statuses are mapped', () => {
  assert.equal(toPaymentStatus({ transaction_status: 'settlement' }), 'paid');
  assert.equal(toPaymentStatus({ transaction_status: 'capture', fraud_status: 'challenge' }), 'pending');
  assert.equal(toPaymentStatus({ transaction_status: 'deny' }), 'pending');
  assert.equal(toPaymentStatus({ transaction_status: 'expire' }), 'failed');
  assert.throws(() => toPaymentStatus({ transaction_status: 'new' }));
});

test('createPayment sends the total and authentication to the sandbox', async (t) => {
  const mock = t.mock.method(globalThis, 'fetch', async () => Response.json({ token: 'x' }, { status: 201 }));
  await createPayment({ orderId: 'A', items: [{ id: '1', name: 'Suit', price: 500000, quantity: 2 }] });
  const [url, options] = mock.mock.calls[0].arguments;
  assert.equal(url, 'https://app.sandbox.midtrans.com/snap/v1/transactions');
  assert.equal(options.headers.Authorization, `Basic ${btoa('test-key:')}`);
  assert.equal(JSON.parse(options.body).transaction_details.gross_amount, 1000000);
});

test('a 404 inside an HTTP 200 is an error', async (t) => {
  t.mock.method(globalThis, 'fetch', async () => Response.json({ status_code: '404' }));
  await assert.rejects(getPaymentStatus('A'), /lookup failed/);
});
