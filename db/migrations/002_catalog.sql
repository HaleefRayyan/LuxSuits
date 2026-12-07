ALTER TABLE suits
  ADD COLUMN color text NOT NULL DEFAULT '',
  ADD COLUMN occasions text[] NOT NULL DEFAULT '{}';

-- Pickup the day before the event, return the day after, then 2 days for
-- cleaning and alterations. The end date is exclusive.
CREATE FUNCTION rental_block(event date) RETURNS daterange LANGUAGE sql IMMUTABLE AS $$
  SELECT daterange(event - 1, event + 4);
$$;

-- Garments free for an event. Holds that have run out do not count.
CREATE FUNCTION free_garments(event date) RETURNS SETOF garments LANGUAGE sql STABLE AS $$
  SELECT g.* FROM garments g
  WHERE g.condition = 'available' AND NOT EXISTS (
    SELECT 1 FROM booking_items i JOIN bookings b ON b.id = i.booking_id
    WHERE i.garment_id = g.id AND i.active AND i.blocked && rental_block(event)
      AND NOT (b.status = 'held' AND b.hold_expires_at < now())
  );
$$;
