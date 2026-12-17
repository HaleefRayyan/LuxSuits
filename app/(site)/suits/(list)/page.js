import Link from 'next/link';
import { CatalogControls } from '../../../../components/catalog-controls.js';
import { Rack } from '../../../../components/rack.js';
import { SuitGrid } from '../../../../components/suit-grid.js';
import { listSuits } from '../../../../lib/catalog.js';
import { addDays, earliestEvent, formatDate, parseEventDate } from '../../../../lib/dates.js';
import { readFilters, toQuery, whatsappUrl } from '../../../../lib/options.js';
import { pageMeta } from '../../../../lib/seo.js';

export const metadata = pageMeta({ title: 'Koleksi', description: 'Semua jas dan tuksedo sewa LuxSuits. Saring menurut tanggal acara, ukuran, jenis acara, dan warna, lalu lihat harga sewa dan ketersediaan.', path: '/suits' });

// Nearby dates that do have matching suits.
async function nearbyDates(date, filters, min) {
  const dates = [-2, -1, 1, 2, 3].map((n) => addDays(date, n)).filter((d) => d >= min);
  const counts = await Promise.all(dates.map((d) => listSuits({ ...filters, date: d, limit: 1 })));
  return dates.filter((_, i) => counts[i].length > 0).slice(0, 3);
}

export default async function Suits({ searchParams }) {
  const params = await searchParams;
  const min = earliestEvent();
  const { date, error } = parseEventDate(params.date, min);
  const { view: chosenView, ...filters } = readFilters(params);
  const view = chosenView ?? (date || filters.size ? 'semua' : 'rak');
  const suits = error ? [] : await listSuits({ date, ...filters });
  const nearby = date && suits.length === 0 ? await nearbyDates(date, filters, min) : [];
  const rawDate = typeof params.date === 'string' ? params.date : undefined;
  const query = toQuery({ date, ...filters, view: chosenView });
  const rackSuits = suits.slice(0, 12);

  return (
    <div className="wrap page">
      <h1>Koleksi</h1>
      <CatalogControls values={{ date: rawDate, ...filters, view: chosenView }} view={view} min={min} max={addDays(min, 365)} error={error}>
        {suits.length > 0 && (
          <>
            <p className="muted">{suits.length} setelan{date && ` tersedia untuk ${formatDate(date)}`}</p>
            {view === 'rak'
              ? <div className="bleed"><Rack key={query} id="koleksi" suits={rackSuits} query={query} /></div>
              : <SuitGrid suits={suits} query={query} eager={3} />}
            {view === 'rak' && suits.length > rackSuits.length && (
              <p><Link href={`/suits${toQuery({ date, ...filters, view: 'semua' })}`}>Lihat semua {suits.length} setelan</Link></p>
            )}
          </>
        )}
        {suits.length === 0 && !error && (
          <div className="empty">
            <h2>Belum ada yang cocok</h2>
            {nearby.length > 0 && (
              <>
                <p>Tersedia pada tanggal terdekat:</p>
                <ul className="chips">
                  {nearby.map((d) => <li key={d}><Link href={`/suits${toQuery({ date: d, ...filters, view: chosenView })}`}>{formatDate(d)}</Link></li>)}
                </ul>
              </>
            )}
            {filters.size && <p><Link href={`/suits${toQuery({ date, ...filters, size: undefined, view: chosenView })}`}>Lihat ukuran lain</Link></p>}
            <p><a href={whatsappUrl('Halo LuxSuits, saya mencari setelan yang belum ada di koleksi.')}>Tanya lewat WhatsApp</a></p>
          </div>
        )}
      </CatalogControls>
    </div>
  );
}
