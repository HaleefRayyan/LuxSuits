import Link from 'next/link';
import { SHOP, whatsappUrl } from '../lib/options.js';
import { Logo } from './logo.js';
import { Nav } from './nav.js';

// Header and footer of the public site.
export function SiteFrame({ children }) {
  return (
    <>
      <a href="#isi" className="skip">Langsung ke isi</a>
      <header className="top">
        <Link href="/" aria-label="LuxSuits, beranda"><Logo /></Link>
        <Nav />
      </header>
      <main id="isi">{children}</main>
      <footer>
        <div className="footer-inner">
          <nav aria-label="Kaki halaman">
            <Link href="/suits">Koleksi</Link>
            <Link href="/cara-sewa">Cara sewa</Link>
            <Link href="/cek-pesanan">Cek pesanan</Link>
            <Link href="/kontak">Kontak</Link>
            <Link href="/syarat">Syarat dan privasi</Link>
          </nav>
          <p>{SHOP.address}<br />{SHOP.hours}<br /><a href={whatsappUrl('Halo LuxSuits, saya ingin bertanya.')}>WhatsApp</a></p>
        </div>
        <p className="footer-mark" aria-hidden="true"><Logo /></p>
      </footer>
    </>
  );
}
