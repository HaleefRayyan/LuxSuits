-- Sample bookings for the admin pages, with dates relative to today in Jakarta.
-- Loaded only into the local development database (lib/local-db.js), never by
-- npm run db:seed: on a real database they would block garments.
CREATE TEMP TABLE sample (
  name text, phone text, suit text, jacket text, trousers text, event_offset int,
  status text, fulfillment text, address text, collection boolean,
  pay text, method text, review boolean, hold_minutes int, created_days int, notes text
);

INSERT INTO sample VALUES
 ('Ahmad Fauzi',     '0812 1111 2034', 'navy',            '50', '34',  1, 'confirmed', 'pickup',   '', false, 'paid', 'qris',        false, null,  6, 'Minta celana dipendekkan 2 cm.'),
 ('Rizky Pratama',   '0813 2222 4810', 'black-classic',   '48', '32',  1, 'confirmed', 'delivery', 'Jl. Kemang Raya No. 12, Mampang Prapatan, Jakarta Selatan', true, 'paid', 'gopay', false, null, 9, ''),
 ('Dimas Saputra',   '0857 3333 1290', 'charcoal',        '52', '36', -1, 'picked_up', 'pickup',   '', false, 'paid', 'gopay',       false, null, 12, ''),
 ('Bagas Nugroho',   '0821 4444 7712', 'ivory',           '46', '30', -3, 'picked_up', 'pickup',   '', false, 'paid', 'qris',        false, null, 15, ''),
 ('Galih Permana',   '0819 5555 3301', 'black-classic',   '50', '34',  0, 'picked_up', 'delivery', 'Jl. Pramuka No. 8, Matraman, Jakarta Timur', false, 'paid', 'credit_card', false, null, 8, ''),
 ('Fajar Hidayat',   '0878 6666 9021', 'midnight-tuxedo', '50', '34',  6, 'held',      'pickup',   '', false, 'pending', null,      false, 18,    0, ''),
 ('Yoga Prasetyo',   '0812 7777 5563', 'brown-check',     '48', '32',  4, 'confirmed', 'pickup',   '', false, 'paid', 'shopeepay',   true,  null,  3, ''),
 ('Taufik Ramadhan', '0838 8888 1147', 'navy',            '52', '36',  2, 'confirmed', 'pickup',   '', false, 'paid', 'qris',        false, null,  4, ''),
 ('Hendra Kusuma',   '0811 9999 6620', 'black-tuxedo',    '52', '36',  9, 'confirmed', 'delivery', 'Jl. Tebet Raya No. 41, Tebet, Jakarta Selatan', true, 'paid', 'credit_card', false, null, 5, 'Antar sebelum pukul 12.00.'),
 ('Kevin Santoso',   '0815 1212 8034', 'navy',            '48', '32', 12, 'confirmed', 'pickup',   '', false, 'paid', 'qris',        false, null,  2, ''),
 ('Rudi Hartono',    '0856 3434 2290', 'charcoal',        '50', '34',  8, 'cancelled', 'pickup',   '', false, 'refunded', 'gopay',   false, null,  7, 'Acara diundur, pelanggan membatalkan.'),
 ('Andi Wijaya',     '0822 5656 4471', 'ivory',           '48', '32',  5, 'expired',   'pickup',   '', false, 'failed', 'qris',      false, null,  1, ''),
 ('Arif Wibowo',     '0817 7878 9902', 'camel',           '50', '34', -6, 'returned',  'pickup',   '', false, 'paid', 'shopeepay',   false, null, 20, '');

DO $$
DECLARE
  s sample;
  today date := (now() AT TIME ZONE 'Asia/Jakarta')::date;
  suit suits;
  event date;
  created timestamptz;
  customer_id bigint;
  booking_id bigint;
  fee integer;
BEGIN
  FOR s IN SELECT * FROM sample ORDER BY created_days DESC LOOP
    SELECT * INTO suit FROM suits WHERE slug = s.suit;
    event := today + s.event_offset;
    created := now() - make_interval(days => s.created_days, hours => 2);
    fee := CASE WHEN s.fulfillment = 'delivery' THEN 35000 + CASE WHEN s.collection THEN 35000 ELSE 0 END ELSE 0 END;

    INSERT INTO customers (name, email, phone, created_at)
    VALUES (s.name, lower(replace(s.name, ' ', '.')) || '@example.com', s.phone, created)
    RETURNING id INTO customer_id;

    INSERT INTO bookings (customer_id, hold_expires_at, pickup_date, event_date, return_date,
      rental_total, deposit_total, fulfillment, address, collection, notes, created_at)
    VALUES (customer_id, now() + make_interval(mins => coalesce(s.hold_minutes, 45)), event - 1, event, event + 1,
      suit.rental_price, suit.deposit, s.fulfillment, s.address, s.collection, s.notes, created)
    RETURNING id INTO booking_id;

    INSERT INTO booking_items (booking_id, garment_id, blocked)
    SELECT booking_id, g.id, rental_block(event) FROM garments g
    WHERE g.suit_id = suit.id
      AND ((g.kind = 'jacket' AND g.size = s.jacket) OR (g.kind = 'trousers' AND g.size = s.trousers));

    IF s.status <> 'held' THEN
      UPDATE bookings SET status = s.status WHERE id = booking_id;
    END IF;

    INSERT INTO payments (booking_id, order_id, amount, status, needs_review, transaction_id,
      payment_type, created_at, updated_at)
    VALUES (booking_id, 'LX' || lpad(booking_id::text, 5, '0') || '-1', suit.rental_price + fee + suit.deposit
        + CASE WHEN s.review THEN 50000 ELSE 0 END, -- a mismatch for the review example
      s.pay, s.review, CASE WHEN s.pay <> 'pending' THEN 'sample-' || booking_id END,
      s.method, created, created + interval '4 minutes');
  END LOOP;
END $$;

UPDATE garments SET condition = 'repair' WHERE code = 'camel-jacket-52-1';
UPDATE garments SET condition = 'retired' WHERE code = 'ivory-trousers-38-1';
