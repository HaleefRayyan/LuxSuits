import { ImageResponse } from 'next/og';
import { getSuit } from '../../../../lib/catalog.js';
import { asJpeg, BLACK, OG_SIZE, OgLogo, ogFonts, ogPhoto } from '../../../../lib/og.js';
import { formatPrice, OCCASIONS } from '../../../../lib/options.js';

export const alt = 'Setelan sewa LuxSuits';
export const size = OG_SIZE;
export const contentType = 'image/jpeg';
// Prices and photos change rarely; a shared link picks up a change within the hour.
export const revalidate = 3600;

export default async function Image({ params }) {
  const suit = await getSuit((await params).slug);
  const [fonts, photo] = await Promise.all([ogFonts(), ogPhoto(suit?.photos[0]?.url)]);
  const name = suit?.name ?? 'LuxSuits';
  const occasions = (suit?.occasions ?? []).map((o) => OCCASIONS[o]).filter(Boolean).join(' · ');
  return asJpeg(new ImageResponse(
    (
      <div style={{ display: 'flex', width: '100%', height: '100%', background: BLACK, color: '#fff', fontFamily: 'Hanken' }}>
        {photo && <img src={photo} width={472} height={630} style={{ objectFit: 'cover' }} />}
        <div style={{ display: 'flex', flexDirection: 'column', justifyContent: 'space-between', flex: 1, padding: '60px 68px' }}>
          <OgLogo size={36} />
          <div style={{ display: 'flex', flexDirection: 'column' }}>
            {occasions && <div style={{ fontSize: 26, fontWeight: 700, color: '#cfcfcf', marginBottom: 20 }}>{occasions}</div>}
            <div style={{ fontFamily: 'Bodoni', fontSize: name.length > 16 ? 76 : 96, lineHeight: 1, letterSpacing: -2 }}>{name}</div>
          </div>
          {suit && (
            <div style={{ display: 'flex', flexDirection: 'column', borderTop: '2px solid #fff', paddingTop: 24 }}>
              <div style={{ display: 'flex', alignItems: 'baseline' }}>
                <span style={{ fontSize: 48, fontWeight: 700 }}>{formatPrice(suit.rental_price)}</span>
                <span style={{ fontSize: 28, marginLeft: 14, color: '#cfcfcf' }}>sewa</span>
              </div>
              <div style={{ fontSize: 24, marginTop: 8, color: '#cfcfcf' }}>Jas dan celana, ukuran bisa dipadukan</div>
            </div>
          )}
        </div>
      </div>
    ),
    { ...size, fonts },
  ));
}
