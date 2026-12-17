import Link from 'next/link';
import { BookingFlow } from '../../../components/booking-flow.js';
import { getSizes, getSuit } from '../../../lib/catalog.js';
import { parseEventDate } from '../../../lib/dates.js';
import { toQuery } from '../../../lib/options.js';

export const metadata = { title: 'Sewa', robots: { index: false } };

export default async function Sewa({ searchParams }) {
  const params = await searchParams;
  const { date } = parseEventDate(params.date);
  const suit = typeof params.suit === 'string' ? await getSuit(params.suit) : null;
  if (!suit || !date) {
    return (
      <div className="wrap page narrow">
        <h1>Pilih setelan dulu</h1>
        <p>Tanggal atau setelannya belum lengkap. <Link href="/suits">Lihat koleksi</Link></p>
      </div>
    );
  }
  const sizes = await getSizes(suit.id, date);
  const free = (kind, size) => sizes.some((s) => s.kind === kind && s.size === size && s.free);
  if (!free('jacket', params.jacket) || !free('trousers', params.trousers)) {
    return (
      <div className="wrap page narrow">
        <h1>Ukuran ini baru saja tidak tersedia</h1>
        <p><Link href={`/suits/${suit.slug}${toQuery({ date })}`}>Pilih ukuran lain untuk {suit.name}</Link></p>
        <p><Link href={`/suits${toQuery({ date })}`}>Lihat setelan lain pada tanggal yang sama</Link></p>
      </div>
    );
  }
  return (
    <div className="wrap page">
      <BookingFlow
        suit={{ slug: suit.slug, name: suit.name, rental_price: suit.rental_price, deposit: suit.deposit }}
        date={date}
        jacket={params.jacket}
        trousers={params.trousers}
      />
    </div>
  );
}
