import { Bodoni_Moda, Hanken_Grotesk } from 'next/font/google';
import Link from 'next/link';
import { Logo } from '../components/logo.js';
import { Nav } from '../components/nav.js';
import { SHOP, whatsappUrl } from '../lib/options.js';
import './globals.css';

const display = Bodoni_Moda({ subsets: ['latin'], axes: ['opsz'], variable: '--font-display' });
const text = Hanken_Grotesk({ subsets: ['latin'], variable: '--font-text' });

const site = process.env.VERCEL_PROJECT_PRODUCTION_URL;

export const metadata = {
  metadataBase: new URL(site ? `https://${site}` : 'http://localhost:3000'),
  title: { default: 'LuxSuits: sewa jas untuk wisuda dan acara', template: '%s | LuxSuits' },
  description: 'Sewa jas dan tuksedo untuk wisuda, pesta, dan acara formal.',
};

export default function RootLayout({ children }) {
  return (
    <html lang="id" className={`${display.variable} ${text.variable}`}>
      <body>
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
              <Link href="/kontak">Kontak</Link>
              <Link href="/syarat">Syarat dan privasi</Link>
            </nav>
            <p>{SHOP.address}<br />{SHOP.hours}<br /><a href={whatsappUrl('Halo LuxSuits, saya ingin bertanya.')}>WhatsApp</a></p>
          </div>
          <p className="footer-mark" aria-hidden="true"><Logo /></p>
        </footer>
      </body>
    </html>
  );
}
