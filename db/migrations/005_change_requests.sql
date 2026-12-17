-- Date-change and cancellation requests sent from the booking status page.
-- Staff approve or decline each one; a booking has at most one pending.
CREATE TABLE change_requests (
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  booking_id bigint NOT NULL REFERENCES bookings,
  kind text NOT NULL CHECK (kind IN ('date', 'cancel')),
  new_event_date date,
  refund_amount integer CHECK (refund_amount >= 0),
  reason text NOT NULL DEFAULT '',
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'declined')),
  created_at timestamptz NOT NULL DEFAULT now(),
  decided_at timestamptz,
  CHECK ((kind = 'date') = (new_event_date IS NOT NULL))
);
CREATE UNIQUE INDEX ON change_requests (booking_id) WHERE status = 'pending';
CREATE INDEX ON change_requests (status, created_at);
