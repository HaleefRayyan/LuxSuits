-- How the suit reaches the customer and comes back.
ALTER TABLE bookings
  ADD COLUMN fulfillment text NOT NULL DEFAULT 'pickup' CHECK (fulfillment IN ('pickup', 'delivery')),
  ADD COLUMN address text NOT NULL DEFAULT '',
  ADD COLUMN collection boolean NOT NULL DEFAULT false, -- the shop collects it after the event
  ADD COLUMN notes text NOT NULL DEFAULT '';
