import { sql } from '../../../../lib/db.js';
import { getPaymentStatus, isValidSignature, toPaymentStatus } from '../../../../lib/midtrans.js';

// Midtrans calls this when a payment changes. Any thrown error becomes a 500,
// which makes Midtrans retry.
export async function POST(request) {
  let notification;
  try {
    notification = await request.json();
  } catch {
    return Response.json({ error: 'Invalid JSON' }, { status: 400 });
  }
  if (!isValidSignature(notification)) {
    return Response.json({ error: 'Invalid signature' }, { status: 403 });
  }

  const orderId = notification.order_id;
  const known = await sql`SELECT 1 FROM payments WHERE order_id = ${orderId}`;
  if (known.length === 0) {
    // For example, the dashboard's test notification.
    console.warn('Midtrans notification for unknown order', orderId);
    return Response.json({ result: 'ignored' });
  }

  // Notifications can be late or out of order, so use the current status.
  const current = await getPaymentStatus(orderId);
  const [{ result }] = await sql`
    SELECT apply_payment_status(
      ${orderId}, ${toPaymentStatus(current)}, ${Number(current.gross_amount)},
      ${current.transaction_id ?? null}, ${current.payment_type ?? null}
    ) AS result`;
  if (result === 'needs_review') console.error('Payment needs review', orderId);
  return Response.json({ result });
}
