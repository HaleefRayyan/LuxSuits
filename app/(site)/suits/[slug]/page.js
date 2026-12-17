import Image from 'next/image';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { cache, ViewTransition } from 'react';
import { SuitBooking } from '../../../../components/suit-booking.js';
import { SuitGrid } from '../../../../components/suit-grid.js';
import { getSizes, getSuit, listSuits } from '../../../../lib/catalog.js';
import { addDays, earliestEvent, parseEventDate } from '../../../../lib/dates.js';
import { formatPrice, OCCASIONS, readFilters, toQuery, whatsappUrl } from '../../../../lib/options.js';
import { listText, pageMeta, snippet } from '../../../../lib/seo.js';

const loadSuit = cache(getSuit);

export async function generateMetadata({ params }) {
  const suit = await loadSuit((await params).slug);
  if (!suit) return {};
  const occasions = listText(suit.occasions.map((o) => OCCASIONS[o]?.toLowerCase()).filter(Boolean));
  const lead = `Sewa ${suit.name} ${formatPrice(suit.rental_price)}${occasions ? ` untuk ${occasions}` : ''}. Deposit ${formatPrice(suit.deposit)} dikembalikan.`;
  return pageMeta({
    title: `Sewa ${suit.name}`,
    description: snippet(`${lead} ${suit.description ?? ''}`.trim()),
    path: `/suits/${suit.slug}`,
    siteImage: false,
  });
}

export default async function Suit({ params, searchParams }) {
  const suit = await loadSuit((await params).slug);
  if (!suit) notFound();
  const query = await searchParams;
  const min = earliestEvent();
  const { date, error } = parseEventDate(query.date, min);
  const filters = readFilters(query);
  const [sizes, sameOccasion] = await Promise.all([
    getSizes(suit.id, date),
    listSuits({ date, occasion: suit.occasions[0], limit: 4 }),
  ]);
  const similar = sameOccasion.filter((s) => s.slug !== suit.slug).slice(0, 3);

  return (
    <div className="wrap page">
      <p className="back"><Link href={`/suits${toQuery({ ...filters, date })}`}>Kembali ke hasil</Link></p>
      <div className="detail">
        <div className="gallery">
          {suit.photos.map((photo, i) => {
            const image = (
              <div className="photo" key={photo.url}>
                <Image src={photo.url} alt={photo.alt} fill priority={i === 0} sizes="(max-width: 800px) 100vw, 55vw" />
              </div>
            );
            return i === 0
              ? <ViewTransition key={photo.url} name={`suit-${suit.slug}`} share="morph" default="none">{image}</ViewTransition>
              : image;
          })}
        </div>
        <div className="detail-side">
          <h1>{suit.name}</h1>
          <p className="price">{formatPrice(suit.rental_price)} <span className="muted">per acara, deposit {formatPrice(suit.deposit)}</span></p>
          <p>{suit.description}</p>
          <SuitBooking
            suit={{ slug: suit.slug, rental_price: suit.rental_price, deposit: suit.deposit }}
            sizes={sizes}
            date={date}
            dateError={error}
            rawDate={typeof query.date === 'string' ? query.date : undefined}
            preferredSize={filters.size}
            filters={filters}
            min={min}
            max={addDays(min, 365)}
          />
          <dl>
            <dt>Termasuk</dt><dd>Jas dan celana, sudah dicuci dan disetrika</dd>
            <dt>Warna</dt><dd>{suit.color}</dd>
            <dt>Cocok untuk</dt><dd>{suit.occasions.map((o) => OCCASIONS[o] ?? o).join(', ')}</dd>
            <dt>Deposit</dt><dd>Dikembalikan setelah setelan diperiksa, dikurangi biaya kerusakan atau keterlambatan bila ada</dd>
            <dt>Pengembalian</dt><dd>Sehari setelah acara, tanpa dicuci</dd>
          </dl>
          <p><a href={whatsappUrl(`Halo LuxSuits, saya ingin bertanya tentang ${suit.name}.`)}>Tanya lewat WhatsApp</a></p>
        </div>
      </div>
      {similar.length > 0 && (
        <section>
          <h2>Setelan serupa{date && ' yang tersedia'}</h2>
          <SuitGrid suits={similar} query={toQuery({ ...filters, date })} />
        </section>
      )}
    </div>
  );
}
