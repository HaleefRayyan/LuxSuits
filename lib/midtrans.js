import { createHash, timingSafeEqual } from 'node:crypto';

// Server only: the server key must never reach the browser.
function config() {
  const serverKey = process.env.MIDTRANS_SERVER_KEY;
  if (!serverKey) throw new Error('MIDTRANS_SERVER_KEY is not set');
  const env = process.env.MIDTRANS_IS_PRODUCTION === 'true' ? '' : 'sandbox.';
  return {
    serverKey,
    snapUrl: `https://app.${env}midtrans.com/snap/v1/transactions`,
    apiUrl: `https://api.${env}midtrans.com/v2`,
  };
}

async function request(url, options = {}) {
  const { serverKey } = config();
  const response = await fetch(url, {
    ...options,
    cache: 'no-store',
    signal: AbortSignal.timeout(10_000),
    headers: {
      Accept: 'application/json',
      'Content-Type': 'application/json',
      Authorization: `Basic ${Buffer.from(`${serverKey}:`).toString('base64')}`,
    },
  });
  const body = await response.json();
  if (!response.ok) {
    throw new Error(`Midtrans ${response.status}: ${JSON.stringify(body.error_messages ?? body)}`);
  }
  return body;
}

// items: [{ id, name, price, quantity }] with whole-rupiah prices read from the
// database, never from the browser. Returns { token, redirect_url }.
// Keep expiryMinutes shorter than the booking hold.
export function createPayment({ orderId, items, customer, expiryMinutes = 30 }) {
  const total = items.reduce((sum, item) => sum + item.price * item.quantity, 0);
  return request(config().snapUrl, {
    method: 'POST',
    body: JSON.stringify({
      transaction_details: { order_id: orderId, gross_amount: total },
      item_details: items,
      customer_details: customer,
      credit_card: { secure: true },
      expiry: { unit: 'minutes', duration: expiryMinutes },
      page_expiry: { unit: 'minutes', duration: expiryMinutes },
    }),
  });
}

export async function getPaymentStatus(orderId) {
  const body = await request(`${config().apiUrl}/${encodeURIComponent(orderId)}/status`);
  // Midtrans can report errors such as 404 in the body of an HTTP 200.
  if (body.order_id !== orderId || !body.transaction_status) {
    throw new Error(`Midtrans status lookup failed: ${body.status_code} ${body.status_message}`);
  }
  return body;
}

export function isValidSignature(notification) {
  const { order_id, status_code, gross_amount, signature_key } = notification ?? {};
  if (![order_id, status_code, gross_amount, signature_key].every((v) => typeof v === 'string')) {
    return false;
  }
  const expected = createHash('sha512')
    .update(order_id + status_code + gross_amount + config().serverKey)
    .digest();
  const actual = Buffer.from(signature_key, 'hex');
  return actual.length === expected.length && timingSafeEqual(actual, expected);
}

// Maps a Midtrans status to ours.
export function toPaymentStatus({ transaction_status, fraud_status }) {
  switch (transaction_status) {
    case 'settlement':
    case 'capture':
      return fraud_status && fraud_status !== 'accept' ? 'pending' : 'paid';
    case 'pending':
    case 'authorize':
    case 'deny': // the customer can retry in Snap until it expires
      return 'pending';
    case 'expire':
    case 'cancel':
    case 'failure':
      return 'failed';
    case 'refund':
      return 'refunded';
    case 'partial_refund':
      return 'partially_refunded';
    default:
      throw new Error(`Unknown Midtrans status: ${transaction_status}`);
  }
}
