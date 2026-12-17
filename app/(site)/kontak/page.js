import { JsonLd } from '../../../components/json-ld.js';
import { SHOP, whatsappUrl } from '../../../lib/options.js';
import { pageMeta, shopJsonLd } from '../../../lib/seo.js';

export const metadata = pageMeta({ title: 'Kontak', description: `Alamat toko LuxSuits di ${SHOP.city}, jam buka, dan nomor WhatsApp untuk tanya ukuran atau pesanan.`, path: '/kontak' });

export default function Kontak() {
  return (
    <div className="wrap page narrow">
      <JsonLd data={shopJsonLd()} />
      <h1>Kontak</h1>
      <dl>
        <dt>Alamat</dt><dd>{SHOP.address}<br /><a href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(SHOP.address)}`}>Buka peta</a></dd>
        <dt>Jam buka</dt><dd>{SHOP.hours}</dd>
      </dl>
      <p><a className="button" href={whatsappUrl('Halo LuxSuits, saya ingin bertanya.')}>Tanya lewat WhatsApp</a></p>
    </div>
  );
}
