'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useRef } from 'react';

const GROUPS = [
  ['Operasional', [['/admin', 'Hari ini'], ['/admin/pesanan', 'Pesanan'], ['/admin/pengembalian', 'Pengembalian'], ['/admin/ketersediaan', 'Ketersediaan']]],
  ['Katalog', [['/admin/setelan', 'Setelan'], ['/admin/pelanggan', 'Pelanggan']]],
  ['Pemilik', [['/admin/laporan', 'Laporan'], ['/admin/staf', 'Staf'], ['/admin/email', 'Email']], 'owner'],
];

export function AdminNav({ returns, late, role }) {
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
      {GROUPS.filter(([, , only]) => !only || only === role).map(([title, links]) => (
        <div key={title} className="nav-group" role="group" aria-labelledby={`nav-${title}`}>
          <span id={`nav-${title}`} className="nav-title">{title}</span>
          {links.map(([href, label]) => (
            <Link key={href} href={href} aria-current={current(href) ? 'page' : undefined}>
              <span className="label">{label}</span>
              {href === '/admin/pengembalian' && returns > 0 && (
                <span className={late ? 'count urgent' : 'count'}>
                  {returns}<span className="sr">{late ? ' disewa, ada yang terlambat' : ' sedang disewa'}</span>
                </span>
              )}
            </Link>
          ))}
        </div>
      ))}
    </nav>
  );
}
