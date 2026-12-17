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
      pay.status AS payment, pay.needs_review, pay.payment_type, pay.amount, pay.order_id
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
  return booking;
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
