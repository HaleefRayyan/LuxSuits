import { ImageResponse } from 'next/og';
import { asJpeg, BLACK, OG_SIZE, OgLogo, ogFonts, ogPhoto } from '../lib/og.js';
import { SHOP } from '../lib/options.js';

export const alt = 'LuxSuits: sewa jas untuk wisuda dan acara';
export const size = OG_SIZE;
export const contentType = 'image/jpeg';

export default async function Image() {
  const [fonts, photo] = await Promise.all([ogFonts(), ogPhoto('/photos/hero.jpg')]);
  return asJpeg(new ImageResponse(
    (
      <div style={{ display: 'flex', width: '100%', height: '100%', background: BLACK, color: '#fff', fontFamily: 'Hanken' }}>
        <div style={{ display: 'flex', flexDirection: 'column', justifyContent: 'space-between', width: 700, padding: '64px 72px' }}>
          <OgLogo size={44} />
          <div style={{ display: 'flex', flexDirection: 'column' }}>
            <div style={{ fontFamily: 'Bodoni', fontSize: 84, lineHeight: 1, letterSpacing: -2 }}>Sewa jas untuk wisuda dan acara</div>
            <div style={{ marginTop: 32, fontSize: 30, color: '#cfcfcf' }}>{`Jas dan tuksedo di ${SHOP.city}. Ambil di toko atau diantar.`}</div>
          </div>
        </div>
        {photo && <img src={photo} width={500} height={630} style={{ objectFit: 'cover' }} />}
      </div>
    ),
    { ...size, fonts },
  ));
}
