import Link from 'next/link';
import { SiteFrame } from '../components/site-frame.js';

// Unmatched addresses render outside app/(site), so this adds the site frame.
export default function NotFound() {
  return (
    <SiteFrame>
      <div className="wrap page narrow">
        <h1>Halaman tidak ditemukan</h1>
        <p><Link href="/suits">Lihat koleksi</Link></p>
      </div>
    </SiteFrame>
  );
}
