// Reads for the admin pages. Dates come back as 'YYYY-MM-DD' and times as ISO
// strings, so pages behave the same on Neon and on the local database.
import { sql } from './db.js';
import { today as jakartaToday } from './dates.js';

// Bookings with customer, suit, sizes and latest payment. status may also be
// 'late' or 'active' (held, confirmed or picked up).
export function listBookings({ status = null, q = null, today = jakartaToday(), limit = 200 } = {}) {
  const search = q?.trim() ? `%${q.trim()}%` : null;
  const digits = q?.replace(/\D/g, '').replace(/^0/, '') || null;
  return sql`
    SELECT b.id::int, b.status, b.pickup_date::text, b.event_date::text, b.return_date::text,
      b.fulfillment, b.collection, b.address, b.notes, b.rental_total, b.deposit_total,
      to_char(b.hold_expires_at AT TIME ZONE 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS"Z"') AS hold_expires_at,
      to_char(b.created_at AT TIME ZONE 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS"Z"') AS created_at,
      c.name, c.phone, c.email, s.name AS suit, s.slug, p.url AS photo, it.jacket, it.trousers,
      pay.status AS payment, pay.needs_review, pay.payment_type, pay.amount, pay.order_id,
      rq.id::int AS request_id, rq.kind AS request_kind, rq.new_event_date::text AS request_date,
      rq.refund_amount AS request_refund
    FROM bookings b
    JOIN customers c ON c.id = b.customer_id
    LEFT JOIN LATERAL (
      SELECT min(g.suit_id) AS suit_id,
        min(g.size) FILTER (WHERE g.kind = 'jacket') AS jacket,
        min(g.size) FILTER (WHERE g.kind = 'trousers') AS trousers
      FROM booking_items i JOIN garments g ON g.id = i.garment_id WHERE i.booking_id = b.id
    ) it ON true
    LEFT JOIN suits s ON s.id = it.suit_id
    LEFT JOIN LATERAL (
      SELECT url FROM suit_photos WHERE suit_id = s.id ORDER BY position, id LIMIT 1
    ) p ON true
    LEFT JOIN LATERAL (
      SELECT * FROM payments WHERE booking_id = b.id ORDER BY id DESC LIMIT 1
    ) pay ON true
    LEFT JOIN change_requests rq ON rq.booking_id = b.id AND rq.status = 'pending'
    WHERE (${status}::text IS NULL
        OR (${status}::text = 'late' AND b.status = 'picked_up' AND b.return_date < ${today}::date)
        OR (${status}::text = 'active' AND b.status IN ('held', 'confirmed', 'picked_up'))
        OR b.status = ${status}::text)
      AND (${search}::text IS NULL OR c.name ILIKE ${search}::text OR c.email ILIKE ${search}::text
        OR 'LX' || lpad(b.id::text, 5, '0') ILIKE ${search}::text
        OR (${digits}::text IS NOT NULL AND length(${digits}::text) >= 4
          AND regexp_replace(c.phone, '\\D', '', 'g') LIKE '%' || ${digits}::text || '%'))
    ORDER BY b.created_at DESC
    LIMIT ${limit}::int`;
}

export async function getBooking(id) {
  if (!/^\d{1,9}$/.test(String(id))) return null;
  const [booking] = await sql`
    SELECT b.id::int, b.status, b.pickup_date::text, b.event_date::text, b.return_date::text,
      b.fulfillment, b.collection, b.address, b.notes, b.rental_total, b.deposit_total,
      (upper(rental_block(b.event_date)) - 1)::text AS free_after,
      to_char(b.hold_expires_at AT TIME ZONE 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS"Z"') AS hold_expires_at,
      to_char(b.created_at AT TIME ZONE 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS"Z"') AS created_at,
      c.name, c.phone, c.email
    FROM bookings b JOIN customers c ON c.id = b.customer_id
    WHERE b.id = ${Number(id)}::int`;
  if (!booking) return null;
  booking.items = await sql`
    SELECT g.id::int, g.code, g.kind, g.size, g.condition, s.name AS suit, s.slug, p.url AS photo
    FROM booking_items i JOIN garments g ON g.id = i.garment_id JOIN suits s ON s.id = g.suit_id
    LEFT JOIN LATERAL (SELECT url FROM suit_photos WHERE suit_id = s.id ORDER BY position, id LIMIT 1) p ON true
    WHERE i.booking_id = ${booking.id}::int ORDER BY g.kind`;
  booking.payments = await sql`
    SELECT order_id, amount, status, needs_review, payment_type, transaction_id,
      to_char(created_at AT TIME ZONE 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS"Z"') AS created_at,
      to_char(updated_at AT TIME ZONE 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS"Z"') AS updated_at
    FROM payments WHERE booking_id = ${booking.id}::int ORDER BY id`;
  booking.request = await pendingRequest(booking.id);
  return booking;
}

// The booking's pending date-change or cancellation request, or null. A date
// change also says whether the sizes are free on the new date.
export async function pendingRequest(bookingId) {
  const [request] = await sql`
    SELECT id::int, kind, new_event_date::text, refund_amount, reason,
      to_char(created_at AT TIME ZONE 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS"Z"') AS created_at
    FROM change_requests WHERE booking_id = ${bookingId}::int AND status = 'pending'`;
  if (!request) return null;
  if (request.kind === 'date') {
    request.available = (await freeDates(bookingId, request.new_event_date, request.new_event_date)).length > 0;
  }
  return request;
}

// Event dates in [from, to] on which every size in the booking has a garment
// of the same suit free, not counting the booking's own block.
export async function freeDates(bookingId, from, to) {
  const rows = await sql`
    SELECT d::date::text AS date
    FROM generate_series(${from}::date, ${to}::date, interval '1 day') d
    WHERE NOT EXISTS (
      SELECT 1 FROM booking_items mine JOIN garments want ON want.id = mine.garment_id
      WHERE mine.booking_id = ${bookingId}::int AND NOT EXISTS (
        SELECT 1 FROM garments g
        WHERE g.suit_id = want.suit_id AND g.kind = want.kind AND g.size = want.size
          AND g.condition = 'available' AND NOT EXISTS (
            SELECT 1 FROM booking_items i JOIN bookings o ON o.id = i.booking_id
            WHERE i.garment_id = g.id AND i.active AND i.booking_id <> ${bookingId}::int
              AND i.blocked && rental_block(d::date)
              AND NOT (o.status = 'held' AND o.hold_expires_at < now()))))
    ORDER BY d`;
  return rows.map((r) => r.date);
}

// Garments (optionally of one suit) and their bookings that touch the window.
export async function getAvailability({ from, days, suit = null }) {
  const garments = await sql`
    SELECT g.id::int, g.code, g.kind, g.size, g.condition, s.name AS suit, s.slug
    FROM garments g JOIN suits s ON s.id = g.suit_id
    WHERE (${suit}::text IS NULL OR s.slug = ${suit}::text) AND g.condition <> 'retired'
    ORDER BY s.id, g.kind, g.size`;
  const blocks = await sql`
    SELECT i.garment_id::int, b.id::int AS booking, b.status, c.name,
      lower(i.blocked)::text AS start, (upper(i.blocked) - 1)::text AS last, b.return_date::text
    FROM booking_items i JOIN bookings b ON b.id = i.booking_id JOIN customers c ON c.id = b.customer_id
    WHERE i.active AND i.blocked && daterange(${from}::date, ${from}::date + ${days}::int)
      AND NOT (b.status = 'held' AND b.hold_expires_at < now())`;
  return { garments, blocks };
}

export function listSuitsAdmin() {
  return sql`
    SELECT s.id::int, s.slug, s.name, s.color, s.occasions, s.rental_price, s.deposit, s.published,
      p.url AS photo, count(g.id)::int AS garments,
      (count(g.id) FILTER (WHERE g.condition = 'repair'))::int AS repair,
      (count(g.id) FILTER (WHERE g.condition = 'retired'))::int AS retired
    FROM suits s
    LEFT JOIN LATERAL (SELECT url FROM suit_photos WHERE suit_id = s.id ORDER BY position, id LIMIT 1) p ON true
    LEFT JOIN garments g ON g.suit_id = s.id
    GROUP BY s.id, p.url ORDER BY s.id`;
}

export async function getSuitAdmin(slug, today = jakartaToday()) {
  const [suit] = await sql`
    SELECT id::int, slug, name, description, color, occasions, rental_price, deposit, published
    FROM suits WHERE slug = ${slug}`;
  if (!suit) return null;
  suit.photos = await sql`
    SELECT id::int, url, alt FROM suit_photos WHERE suit_id = ${suit.id}::int ORDER BY position, id`;
  suit.garments = await sql`
    SELECT g.id::int, g.code, g.kind, g.size, g.condition,
      (SELECT min(lower(i.blocked))::text FROM booking_items i
        WHERE i.garment_id = g.id AND i.active AND upper(i.blocked) > ${today}::date) AS next_busy
    FROM garments g WHERE g.suit_id = ${suit.id}::int ORDER BY g.kind, g.size, g.code`;
  return suit;
}


// Payments touched in [from, to] (YYYY-MM-DD, inclusive, Jakarta days).
export function listPayments({ from, to }) {
  return sql`
    SELECT p.id::int, p.order_id, p.amount, p.status, p.needs_review, p.payment_type,
      to_char(p.updated_at AT TIME ZONE 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS"Z"') AS paid_at,
      b.id::int AS booking_id, b.status AS booking_status, b.rental_total, b.deposit_total, b.fulfillment, b.collection,
      c.name, s.name AS suit, s.slug
    FROM payments p JOIN bookings b ON b.id = p.booking_id JOIN customers c ON c.id = b.customer_id
    LEFT JOIN LATERAL (
      SELECT min(g.suit_id) AS suit_id FROM booking_items i JOIN garments g ON g.id = i.garment_id WHERE i.booking_id = b.id
    ) it ON true
    LEFT JOIN suits s ON s.id = it.suit_id
    WHERE (p.updated_at AT TIME ZONE 'Asia/Jakarta')::date BETWEEN ${from}::date AND ${to}::date
    ORDER BY p.updated_at DESC`;
}

export function listRefunds({ from, to }) {
  return sql`
    SELECT r.id::int, r.amount, r.kind, r.reason, r.status, p.payment_type,
      to_char(r.created_at AT TIME ZONE 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS"Z"') AS created_at,
      b.id::int AS booking_id, c.name
    FROM refunds r JOIN bookings b ON b.id = r.booking_id JOIN customers c ON c.id = b.customer_id
    LEFT JOIN payments p ON p.id = r.payment_id
    WHERE (r.created_at AT TIME ZONE 'Asia/Jakarta')::date BETWEEN ${from}::date AND ${to}::date
    ORDER BY r.created_at DESC`;
}

// Deposits paid and not yet refunded: bookings confirmed or out now.
export async function depositsHeld() {
  const [row] = await sql`
    SELECT coalesce(sum(b.deposit_total), 0)::int AS amount, count(*)::int AS bookings
    FROM bookings b WHERE b.status IN ('confirmed', 'picked_up')`;
  return row;
}
