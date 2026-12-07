import { sql } from './db.js';

// With a date, only suits with a free jacket (in the size, if given) and free
// trousers. Without one, only suits that stock the size.
export function listSuits({ date = null, size = null, occasion = null, color = null, limit = 100 } = {}) {
  return sql`
    SELECT s.slug, s.name, s.color, s.occasions, s.rental_price, p.url AS photo, p.alt
    FROM suits s
    LEFT JOIN LATERAL (
      SELECT url, alt FROM suit_photos WHERE suit_id = s.id ORDER BY position, id LIMIT 1
    ) p ON true
    WHERE s.published
      AND (${occasion}::text IS NULL OR ${occasion}::text = ANY (s.occasions))
      AND (${color}::text IS NULL OR s.color = ${color}::text)
      AND (${size}::text IS NULL OR EXISTS (
        SELECT 1 FROM garments g WHERE g.suit_id = s.id AND g.kind = 'jacket'
          AND g.size = ${size}::text AND g.condition = 'available'))
      AND (${date}::date IS NULL OR (
        EXISTS (SELECT 1 FROM free_garments(${date}::date) g WHERE g.suit_id = s.id
          AND g.kind = 'jacket' AND (${size}::text IS NULL OR g.size = ${size}::text))
        AND EXISTS (SELECT 1 FROM free_garments(${date}::date) g WHERE g.suit_id = s.id
          AND g.kind = 'trousers')))
    ORDER BY s.id LIMIT ${limit}::int`;
}

export async function getSuit(slug) {
  const [suit] = await sql`
    SELECT id, slug, name, description, color, occasions, rental_price, deposit
    FROM suits WHERE slug = ${slug} AND published`;
  if (!suit) return null;
  suit.photos = await sql`
    SELECT url, alt FROM suit_photos WHERE suit_id = ${suit.id} ORDER BY position, id`;
  return suit;
}

// [{ kind, size, free }]; without a date, free means it is in service.
export function getSizes(suitId, date = null) {
  return sql`
    SELECT g.kind, g.size, bool_or(g.condition = 'available'
      AND (${date}::date IS NULL OR f.id IS NOT NULL)) AS free
    FROM garments g
    LEFT JOIN free_garments(coalesce(${date}::date, current_date)) f ON f.id = g.id
    WHERE g.suit_id = ${suitId} AND g.kind IN ('jacket', 'trousers') AND g.condition <> 'retired'
    GROUP BY g.kind, g.size ORDER BY g.kind, g.size`;
}
