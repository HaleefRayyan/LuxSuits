'use client';

import Link from 'next/link';
import { useMemo, useState } from 'react';
import { OCCASIONS, toQuery } from '../lib/options.js';
import { Rack } from './rack.js';

export function HomeRack({ suits, date }) {
  const [occasion, setOccasion] = useState('wisuda');
  const shown = useMemo(
    () => suits.filter((s) => s.occasions.includes(occasion)).slice(0, 12),
    [suits, occasion],
  );
  return (
    <>
      <div className="tabs" role="group" aria-label="Pilih acara">
        {Object.entries(OCCASIONS).map(([key, label]) => (
          <button key={key} type="button" aria-pressed={key === occasion} onClick={() => setOccasion(key)}>
            {label}
          </button>
        ))}
      </div>
      {shown.length > 0
        ? <Rack key={`${occasion}-${date}`} id={`beranda-${occasion}`} suits={shown} query={toQuery({ date, occasion })} />
        : <p className="empty">Semua setelan untuk acara ini sudah disewa pada tanggal itu. Coba tanggal atau acara lain.</p>}
      <p className="after-rack"><Link href={`/suits${toQuery({ date, occasion, view: 'semua' })}`}>Lihat semua</Link></p>
    </>
  );
}
