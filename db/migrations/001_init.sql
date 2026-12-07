CREATE EXTENSION IF NOT EXISTS btree_gist;

-- A design customers browse. Prices are whole rupiah.
CREATE TABLE suits (
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  slug text NOT NULL UNIQUE,
  name text NOT NULL,
  description text NOT NULL DEFAULT '',
  rental_price integer NOT NULL CHECK (rental_price >= 0),
  deposit integer NOT NULL DEFAULT 0 CHECK (deposit >= 0),
  published boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE suit_photos (
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  suit_id bigint NOT NULL REFERENCES suits ON DELETE CASCADE,
  url text NOT NULL,
  alt text NOT NULL DEFAULT '',
  position integer NOT NULL DEFAULT 0
);
CREATE INDEX ON suit_photos (suit_id, position);

-- One row per physical garment.
CREATE TABLE garments (
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  suit_id bigint NOT NULL REFERENCES suits,
  code text NOT NULL UNIQUE, -- the label on the garment
  kind text NOT NULL CHECK (kind IN ('jacket', 'trousers', 'vest', 'shirt', 'shoes', 'accessory')),
  size text NOT NULL,
  condition text NOT NULL DEFAULT 'available' CHECK (condition IN ('available', 'repair', 'retired'))
);
CREATE INDEX ON garments (suit_id, kind, size);

CREATE TABLE customers (
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  name text NOT NULL,
  email text NOT NULL,
  phone text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX ON customers (lower(email));

CREATE TABLE bookings (
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  customer_id bigint NOT NULL REFERENCES customers,
  status text NOT NULL DEFAULT 'held'
    CHECK (status IN ('held', 'confirmed', 'picked_up', 'returned', 'expired', 'cancelled')),
  hold_expires_at timestamptz NOT NULL DEFAULT now() + interval '45 minutes',
  pickup_date date NOT NULL,
  event_date date NOT NULL,
  return_date date NOT NULL,
  rental_total integer NOT NULL CHECK (rental_total >= 0),
  deposit_total integer NOT NULL CHECK (deposit_total >= 0),
  created_at timestamptz NOT NULL DEFAULT now(),
  CHECK (pickup_date <= event_date AND event_date <= return_date)
);
CREATE INDEX ON bookings (hold_expires_at) WHERE status = 'held';
CREATE INDEX ON bookings (customer_id);

-- "blocked" covers pickup through return plus cleaning time. The exclusion
-- constraint makes it impossible to book one garment twice at once.
CREATE TABLE booking_items (
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  booking_id bigint NOT NULL REFERENCES bookings,
  garment_id bigint NOT NULL REFERENCES garments,
  blocked daterange NOT NULL CHECK (NOT isempty(blocked) AND NOT lower_inf(blocked) AND NOT upper_inf(blocked)),
  active boolean NOT NULL DEFAULT true,
  CONSTRAINT no_double_booking
    EXCLUDE USING gist (garment_id WITH =, blocked WITH &&) WHERE (active)
);
CREATE INDEX ON booking_items (booking_id);

CREATE TABLE payments (
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  booking_id bigint NOT NULL REFERENCES bookings,
  order_id text NOT NULL UNIQUE, -- sent to Midtrans
  amount integer NOT NULL CHECK (amount > 0),
  status text NOT NULL DEFAULT 'pending'
    CHECK (status IN ('pending', 'paid', 'failed', 'refunded', 'partially_refunded')),
  needs_review boolean NOT NULL DEFAULT false,
  transaction_id text,
  payment_type text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX ON payments (booking_id);

-- Garments stay blocked unless the booking has expired or been cancelled.
CREATE FUNCTION sync_booking_items() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  UPDATE booking_items SET active = NEW.status NOT IN ('expired', 'cancelled')
  WHERE booking_id = NEW.id;
  RETURN NULL;
END $$;

CREATE TRIGGER booking_status_changed AFTER UPDATE OF status ON bookings
FOR EACH ROW WHEN (OLD.status IS DISTINCT FROM NEW.status)
EXECUTE FUNCTION sync_booking_items();

-- Call before checking availability or creating a booking.
CREATE FUNCTION release_expired_holds() RETURNS void LANGUAGE sql AS $$
  UPDATE bookings SET status = 'expired' WHERE status = 'held' AND hold_expires_at < now();
$$;

-- Records a payment status and updates its booking in one transaction. Safe to
-- repeat. Returns 'unknown', 'ignored', 'applied' or 'needs_review'.
CREATE FUNCTION apply_payment_status(
  p_order_id text, p_status text, p_amount numeric, p_transaction_id text, p_payment_type text
) RETURNS text LANGUAGE plpgsql AS $$
DECLARE
  payment payments;
  booking bookings;
  review boolean := false;
BEGIN
  SELECT * INTO payment FROM payments WHERE order_id = p_order_id FOR UPDATE;
  IF NOT FOUND THEN RETURN 'unknown'; END IF;

  IF p_amount IS DISTINCT FROM payment.amount THEN
    UPDATE payments SET needs_review = true, updated_at = now() WHERE id = payment.id;
    RETURN 'needs_review';
  END IF;

  IF payment.status = p_status AND p_status <> 'pending' THEN RETURN 'ignored'; END IF;
  -- Never move backwards from a completed payment.
  IF (payment.status = 'paid' AND p_status = 'pending')
    OR (payment.status = 'partially_refunded' AND p_status <> 'refunded')
    OR payment.status = 'refunded' THEN
    RETURN 'ignored';
  END IF;

  SELECT * INTO booking FROM bookings WHERE id = payment.booking_id FOR UPDATE;

  IF p_status = 'paid' THEN
    IF booking.status IN ('held', 'expired') THEN
      BEGIN
        UPDATE bookings SET status = 'confirmed' WHERE id = booking.id;
      EXCEPTION WHEN exclusion_violation THEN
        review := true; -- paid late and the garment is gone
      END;
    ELSE
      review := true; -- cancelled, or already paid for
    END IF;
  ELSIF p_status = 'failed' THEN
    IF payment.status = 'paid' THEN
      review := true; -- a completed payment was reversed
    ELSIF booking.status = 'held' THEN
      UPDATE bookings SET status = 'expired' WHERE id = booking.id;
    END IF;
  END IF;

  UPDATE payments SET
    status = p_status,
    needs_review = needs_review OR review,
    transaction_id = coalesce(p_transaction_id, transaction_id),
    payment_type = coalesce(p_payment_type, payment_type),
    updated_at = now()
  WHERE id = payment.id;

  RETURN CASE WHEN review THEN 'needs_review' ELSE 'applied' END;
END $$;
