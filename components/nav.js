'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';

const LINKS = [['/suits', 'Koleksi'], ['/cara-sewa', 'Cara sewa'], ['/kontak', 'Kontak']];

export function Nav() {
  const path = usePathname();
  return (
    <nav aria-label="Utama">
      {LINKS.map(([href, label]) => (
        <Link key={href} href={href} aria-current={path.startsWith(href) ? 'page' : undefined}>{label}</Link>
      ))}
    </nav>
  );
}
