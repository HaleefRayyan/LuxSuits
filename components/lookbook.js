import Image from 'next/image';
import Link from 'next/link';
import { formatPrice, toQuery } from '../lib/options.js';

const LOOKS = [
  { occasion: 'wisuda', title: 'Wisuda', text: 'Warna yang tetap terlihat di balik toga dan rapi di foto keluarga.', photo: '/photos/look-wisuda.jpg', alt: 'Detail jas biru dengan sapu tangan saku' },
  { occasion: 'pesta', title: 'Pesta', text: 'Tuksedo dan warna berani untuk malam hari.', photo: '/photos/look-pesta.jpg', alt: 'Jas putih berkerah selendang di gantungan' },
  { occasion: 'formal', title: 'Acara formal', text: 'Setelan tenang untuk lamaran, sidang, dan jamuan resmi.', photo: '/photos/look-formal.jpg', alt: 'Setelan abu-abu dengan dasi pada manekin' },
];

// Shop by occasion. Prices come from the suits shown on the page.
export function Lookbook({ suits, date }) {
  return (
    <div className="lookbook">
      {LOOKS.map(({ occasion, title, text, photo, alt }) => {
        const prices = suits.filter((s) => s.occasions.includes(occasion)).map((s) => s.rental_price);
        return (
          <Link key={occasion} href={`/suits${toQuery({ date, occasion, view: 'semua' })}`} className="look">
            <span className="photo"><Image src={photo} alt={alt} fill sizes="(max-width: 800px) 100vw, 34vw" /></span>
            <div className="look-text">
              <h3>{title}</h3>
              <p>{text}</p>
              {prices.length > 0 && <p className="look-price">{prices.length} setelan, mulai {formatPrice(Math.min(...prices))}</p>}
            </div>
          </Link>
        );
      })}
    </div>
  );
}
