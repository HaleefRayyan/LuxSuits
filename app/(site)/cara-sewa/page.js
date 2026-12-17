import Link from 'next/link';
import { Faq } from '../../../components/faq.js';
import { Steps } from '../../../components/steps.js';
import { formatPrice, SHOP } from '../../../lib/options.js';
import { pageMeta } from '../../../lib/seo.js';

export const metadata = pageMeta({ title: 'Cara sewa', description: 'Cara sewa jas di LuxSuits: pilih tanggal dan ukuran, bayar online, ambil atau terima setelan sehari sebelum acara, lalu kembalikan sehari sesudahnya. Lengkap dengan panduan ukuran.', path: '/cara-sewa' });

export default function CaraSewa() {
  return (
    <div className="wrap page">
      <h1>Cara sewa</h1>
      <Steps />
      <section className="prose">
        <h2>Ambil atau antar</h2>
        <p>Ambil gratis di {SHOP.address}, atau diantar di {SHOP.city} seharga {formatPrice(SHOP.deliveryFee)}. Setelan bisa dikembalikan sendiri, atau dijemput seharga {formatPrice(SHOP.collectionFee)}.</p>
        <h2>Panduan ukuran</h2>
        <p>Nomor jas kira-kira setengah lingkar dada dalam sentimeter: lingkar dada 96 cm berarti jas 48. Nomor celana adalah lingkar pinggang dalam inci.</p>
        <p>Di halaman setelan, buka “Bantu pilih ukuran” untuk saran dari tinggi dan berat badan. Kecocokannya diperiksa saat pengambilan.</p>
      </section>
      <section className="faq-section"><h2>Pertanyaan umum</h2><Faq /></section>
      <p><Link href="/suits" className="button">Lihat koleksi</Link></p>
    </div>
  );
}
