// Groups bookings into customers by WhatsApp number: checkout has no
// accounts, so a repeat customer has one customer row per booking.
import { listBookings } from './admin.js';
import { bookingFees, effectiveStatus } from './admin-labels.js';
import { phoneKey } from './lookup.js';

const PAID = ['confirmed', 'picked_up', 'late', 'returned'];

export async function listCustomers({ q = null, today }) {
  const bookings = (await listBookings({ q, today, limit: 2000 })).map((b) => ({ ...b, state: effectiveStatus(b, today) }));
  const byKey = new Map();
  for (const b of bookings) { // newest first
    const key = phoneKey(b.phone);
    if (!byKey.has(key)) byKey.set(key, { key, name: b.name, phone: b.phone, email: b.email, bookings: [] });
    byKey.get(key).bookings.push(b);
  }
  return [...byKey.values()].map((c) => {
    const paid = c.bookings.filter((b) => PAID.includes(b.state));
    return {
      ...c,
      rentals: paid.length,
      spent: paid.reduce((sum, b) => sum + b.rental_total + bookingFees(b), 0),
      lastEvent: c.bookings.map((b) => b.event_date).sort().at(-1),
      out: c.bookings.find((b) => b.state === 'picked_up' || b.state === 'late')?.state ?? null,
      sizes: paid[0] ? { jacket: paid[0].jacket, trousers: paid[0].trousers } : null,
    };
  });
}

export async function getCustomer(key, today) {
  if (!/^\d{6,15}$/.test(key)) return null;
  return (await listCustomers({ q: key, today })).find((c) => c.key === key) ?? null;
}
