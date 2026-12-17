import Image from 'next/image';
import Link from 'next/link';
import { DateDialog } from '../../components/date-dialog.js';
import { Faq } from '../../components/faq.js';
import { HomeRack } from '../../components/home-rack.js';
import { Lookbook } from '../../components/lookbook.js';
import { Steps } from '../../components/steps.js';
import { getSuit, listSuits } from '../../lib/catalog.js';
import { addDays, earliestEvent, formatDate, parseEventDate } from '../../lib/dates.js';
import { formatPrice, SHOP } from '../../lib/options.js';
import { JsonLd } from '../../components/json-ld.js';
import { pageMeta, shopJsonLd } from '../../lib/seo.js';

export const dynamic = 'force-dynamic';

export const metadata = pageMeta({
  description: `Sewa jas dan tuksedo untuk wisuda, pesta, dan acara formal di ${SHOP.city}. Pilih tanggal acara, padukan ukuran jas dan celana, lalu ambil di toko atau minta diantar.`,
  path: '/',
  ogTitle: 'LuxSuits: sewa jas untuk wisuda dan acara',
});

export default async function Home({ searchParams }) {
  const { date, error } = parseEventDate((await searchParams).date);
  const [suits, hero] = await Promise.all([listSuits({ date }), getSuit('black-classic')]);
  const min = earliestEvent();
  const range = { min, max: addDays(min, 365) };
  return (
    <>
      <JsonLd data={shopJsonLd()} />
      <section className="hero">
        <div className="hero-photo">
          <Image src="/photos/hero.jpg" alt="Jas hitam bergaris halus di atas meja kayu, terkena cahaya" fill priority sizes="100vw" />
        </div>
        <div className="hero-text">
          <h1>Jas yang pas untuk hari wisuda Anda</h1>
          {hero && (
            <p><Link href={`/suits/${hero.slug}`}>{hero.name}</Link>, {formatPrice(hero.rental_price)} per acara</p>
          )}
          <DateDialog action="/#rak" date={date} {...range} className="button light" />
        </div>
      </section>

      <section id="rak" className="rack-section">
        <div className="wrap rack-head">
          <h2>Pilih dari rak</h2>
          <div>
            {error && <p role="alert" className="error">{error}</p>}
            {date
              ? <p>Tersedia untuk {formatDate(date)}. <Link href="/" scroll={false}>Hapus tanggal</Link></p>
              : <p>Geser terus, raknya tidak ada ujungnya.</p>}
            <DateDialog key={date} action="/#rak" date={date} {...range} label={date ? 'Ganti tanggal' : 'Pilih tanggal'} className="button quiet" />
          </div>
        </div>
        <HomeRack suits={suits} date={date} />
      </section>

      <section className="looks">
        <h2 className="wrap">Untuk acara apa?</h2>
        <Lookbook suits={suits} date={date} />
      </section>

      <section className="wrap editorial">
        <div className="photo"><Image src="/photos/rack.jpg" alt="Deretan jas tergantung di toko" fill sizes="(max-width: 800px) 100vw, 55vw" /></div>
        <div>
          <h2>Yang Anda dapatkan</h2>
          <dl className="ruled">
            <dt>Setelan</dt><dd>Jas dan celana, sudah dicuci dan disetrika</dd>
            <dt>Ukuran</dt><dd>Jas dan celana dipilih terpisah, dengan bantuan ukuran</dd>
            <dt>Waktu</dt><dd>Siap sehari sebelum acara, kembali sehari setelahnya</dd>
            <dt>Antar</dt><dd>Ambil gratis, atau diantar di {SHOP.city} seharga {formatPrice(SHOP.deliveryFee)}</dd>
            <dt>Deposit</dt><dd>Terlihat sejak awal, kembali setelah setelan diperiksa</dd>
          </dl>
        </div>
      </section>

      <section className="how">
        <div>
          <h2>Cara sewa</h2>
          <Steps />
          <p><Link href="/cara-sewa">Selengkapnya tentang sewa</Link></p>
        </div>
        <div className="photo"><Image src="/photos/tailor.jpg" alt="Jas biru di samping mesin jahit tua" fill sizes="(max-width: 800px) 100vw, 45vw" /></div>
      </section>

      <section className="wrap faq-section">
        <h2>Pertanyaan umum</h2>
        <Faq />
      </section>

      <div className="sticky-bar">
        <DateDialog key={`bar-${date}`} action="/#rak" date={date} {...range} label={date ? 'Ganti tanggal' : 'Pilih tanggal'} />
      </div>
    </>
  );
}
