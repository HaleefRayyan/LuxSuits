-- Money paid back to customers: deposits after a return, or cancellations.
CREATE TABLE refunds (
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  booking_id bigint NOT NULL REFERENCES bookings,
  payment_id bigint REFERENCES payments,
  amount integer NOT NULL CHECK (amount >= 0),
  kind text NOT NULL CHECK (kind IN ('deposit', 'cancellation')),
  reason text NOT NULL DEFAULT '',
  status text NOT NULL DEFAULT 'processing' CHECK (status IN ('processing', 'done', 'failed')),
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX ON refunds (booking_id);
CREATE INDEX ON refunds (created_at);
