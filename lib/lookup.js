// Finds a booking for a customer by order code and WhatsApp number. Both must
// match; the caller shows one message for either mismatch.
import { getBooking } from './admin.js';
import { bookingFees, effectiveStatus } from './admin-labels.js';
import { today as jakartaToday } from './dates.js';

// 'LX00012', 'lx-12' or '12' -> 12
export function parseCode(code) {
  const match = String(code ?? '').trim().match(/^(?:lx)?[\s-]*0*(\d{1,9})$/i);
  return match ? Number(match[1]) : null;
}

// '0812-3456', '+62 812 3456' and '62812 3456' all become '8123456'.
export function phoneKey(phone) {
  return String(phone ?? '').replace(/\D/g, '').replace(/^(62|0)/, '');
}

export async function findBooking(code, phone, today = jakartaToday()) {
  const id = parseCode(code);
  const key = phoneKey(phone);
  if (!id || key.length < 8) return null;
  const booking = await getBooking(id);
  if (!booking || phoneKey(booking.phone) !== key) return null;
  const payment = booking.payments.at(-1);
  const [first] = booking.items;
  // Only what the customer's own status page needs.
  return {
    id: booking.id,
    name: booking.name,
    state: effectiveStatus(booking, today),
    pickup_date: booking.pickup_date,
    event_date: booking.event_date,
    return_date: booking.return_date,
    hold_expires_at: booking.hold_expires_at,
    fulfillment: booking.fulfillment,
    address: booking.address,
    collection: booking.collection,
    rental_total: booking.rental_total,
    deposit_total: booking.deposit_total,
    fees: bookingFees(booking),
    payment: payment ? { status: payment.status, type: payment.payment_type } : null,
    suit: first ? { name: first.suit, slug: first.slug, photo: first.photo } : null,
    sizes: booking.items.map((g) => ({ kind: g.kind, size: g.size })),
    request: booking.request && {
      kind: booking.request.kind,
      new_event_date: booking.request.new_event_date,
      refund_amount: booking.request.refund_amount,
      created_at: booking.request.created_at,
    },
  };
}
