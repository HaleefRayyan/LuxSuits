'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useRef } from 'react';

const LINKS = [
  ['/admin', 'Hari ini'],
  ['/admin/pesanan', 'Pesanan'],
  ['/admin/pengembalian', 'Pengembalian'],
  ['/admin/ketersediaan', 'Ketersediaan'],
  ['/admin/setelan', 'Setelan'],
];

export function AdminNav({ returns, late }) {
  const path = usePathname();
  const nav = useRef(null);
  const current = (href) => (href === '/admin' ? path === href : path.startsWith(href));

  // On phones the menu scrolls sideways: keep the current page in view.
  useEffect(() => {
    const el = nav.current;
    const link = el.querySelector('[aria-current]');
    if (!link || el.scrollWidth <= el.clientWidth) return;
    el.scrollLeft += link.getBoundingClientRect().left - el.getBoundingClientRect().left - 12;
  }, [path]);

  return (
    <nav ref={nav} className="admin-nav" aria-label="Admin">
      {LINKS.map(([href, label]) => (
        <Link key={href} href={href} aria-current={current(href) ? 'page' : undefined}>
          <span className="label">{label}</span>
          {href === '/admin/pengembalian' && returns > 0 && (
            <span className={late ? 'count urgent' : 'count'}>
              {returns}<span className="sr">{late ? ' disewa, ada yang terlambat' : ' sedang disewa'}</span>
            </span>
          )}
        </Link>
      ))}
    </nav>
  );
}
