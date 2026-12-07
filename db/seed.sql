-- Sample catalog. Safe to run more than once.
INSERT INTO suits (slug, name, color, occasions, rental_price, deposit, published, description) VALUES
 ('ivory', 'Ivory', 'Putih', '{wisuda,pesta}', 350000, 300000, true, 'Warna gading yang cerah di foto, ringan untuk acara siang.'),
 ('navy', 'Navy Classic', 'Biru', '{wisuda,formal}', 325000, 300000, true, 'Jas biru tua yang cocok untuk hampir semua acara.'),
 ('midnight-tuxedo', 'Midnight Tuxedo', 'Biru', '{pesta,formal}', 500000, 500000, true, 'Tuksedo biru gelap berkerah selendang untuk acara malam.'),
 ('black-tuxedo', 'Black Tuxedo', 'Hitam', '{pesta,formal}', 450000, 500000, true, 'Tuksedo hitam klasik untuk acara malam resmi.'),
 ('black-classic', 'Black Classic', 'Hitam', '{formal,pesta}', 425000, 400000, true, 'Jas hitam yang rapi untuk acara resmi apa pun.'),
 ('brown-check', 'Brown Check', 'Cokelat', '{wisuda,formal}', 400000, 400000, true, 'Motif kotak bernuansa hangat dengan potongan tegas.'),
 ('charcoal', 'Charcoal', 'Abu-abu', '{wisuda,formal}', 350000, 300000, true, 'Abu-abu arang yang mudah dipadukan dengan warna dasi apa pun.'),
 ('camel', 'Camel', 'Cokelat', '{wisuda,pesta}', 375000, 300000, true, 'Cokelat unta yang hangat dan mudah diingat.')
ON CONFLICT (slug) DO NOTHING;

INSERT INTO suit_photos (suit_id, url, alt)
SELECT id, '/photos/suits/' || slug || '.jpg', 'Setelan ' || name FROM suits s
WHERE slug IN ('ivory','navy','midnight-tuxedo','black-tuxedo','black-classic','brown-check','charcoal','camel')
  AND NOT EXISTS (SELECT 1 FROM suit_photos p WHERE p.suit_id = s.id)
ORDER BY id;

INSERT INTO garments (suit_id, code, kind, size)
SELECT s.id, s.slug || '-' || k.kind || '-' || k.size || '-1', k.kind, k.size
FROM suits s CROSS JOIN (VALUES
  ('jacket','46'), ('jacket','48'), ('jacket','50'), ('jacket','52'), ('jacket','54'),
  ('trousers','30'), ('trousers','32'), ('trousers','34'), ('trousers','36'), ('trousers','38')
) AS k(kind, size)
WHERE s.slug IN ('ivory','navy','midnight-tuxedo','black-tuxedo','black-classic','brown-check','charcoal','camel')
ON CONFLICT (code) DO NOTHING;
