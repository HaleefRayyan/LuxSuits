import Link from 'next/link';
import { StatusBadge } from '../../../../components/admin/status-badge.js';
import { listBookings } from '../../../../lib/admin.js';
import { bookingCode, bookingTotal, effectiveStatus, KIND } from '../../../../lib/admin-labels.js';
import { formatShortDate, today } from '../../../../lib/dates.js';
import { formatPrice, toQuery } from '../../../../lib/options.js';

export const dynamic = 'force-dynamic';

export const metadata = { title: 'Pesanan' };

const TABS = [
  ['', 'Semua'],
  ['active', 'Berjalan'],
  ['requests', 'Permintaan'],
  ['held', 'Menunggu bayar'],
  ['confirmed', 'Dikonfirmasi'],
  ['picked_up', 'Sedang disewa'],
  ['late', 'Terlambat'],
  ['returned', 'Selesai'],
  ['closed', 'Batal dan kedaluwarsa'],
];

function matches(tab, { state, request_id }) {
  if (!tab) return true;
  if (tab === 'requests') return Boolean(request_id);
  if (tab === 'active') return ['held', 'confirmed', 'picked_up', 'late'].includes(state);
  if (tab === 'picked_up') return state === 'picked_up' || state === 'late';
  if (tab === 'closed') return state === 'cancelled' || state === 'expired';
  return state === tab;
}

export default async function BookingsPage({ searchParams }) {
  const params = await searchParams;
  const q = typeof params.q === 'string' ? params.q.slice(0, 80) : '';
  const tab = TABS.some(([key]) => key === params.status) ? params.status : '';
  const now = today();
  const all = (await listBookings({ q, today: now })).map((b) => ({ ...b, state: effectiveStatus(b, now) }));
  const shown = all.filter((b) => matches(tab, b));

  return (
    <>
      <header className="admin-head">
        <div>
          <h1>Pesanan</h1>
          <p>Cari dengan nama, nomor WhatsApp, email, atau kode pesanan.</p>
        </div>
      </header>

      <form className="toolbar" role="search" action="/admin/pesanan">
        <label className="search">
          Cari pesanan
          <input type="search" name="q" defaultValue={q} placeholder="Misalnya Ahmad, 0812 1111, atau LX00008" />
        </label>
        {tab && <input type="hidden" name="status" value={tab} />}
        <button type="submit" className="button">Cari</button>
        {q && <Link className="button quiet" href={`/admin/pesanan${toQuery({ status: tab })}`}>Hapus pencarian</Link>}
      </form>

      <ul className="status-tabs" aria-label="Saring menurut status">
        {TABS.map(([key, label]) => {
          const count = all.filter((b) => matches(key, b)).length;
          return (
            <li key={key}>
              <Link href={`/admin/pesanan${toQuery({ status: key, q })}`} aria-current={key === tab ? 'page' : undefined}>
                {label} <small>{count}</small>
              </Link>
            </li>
          );
        })}
      </ul>

      {shown.length ? (
        <div className="table-wrap">
          <table className="table stack">
            <caption className="sr">Daftar pesanan{q ? `, hasil pencarian “${q}”` : ''}</caption>
            <thead>
              <tr>
                <th scope="col">Pelanggan</th>
                <th scope="col">Setelan</th>
                <th scope="col">Acara</th>
                <th scope="col" className="hide-narrow">Pengambilan</th>
                <th scope="col">Status</th>
                <th scope="col" className="num hide-narrow">Total</th>
              </tr>
            </thead>
            <tbody>
              {shown.map((b) => (
                <tr key={b.id}>
                  <td>
                    <Link className="row-link" href={`/admin/pesanan/${b.id}`}>{b.name}</Link>
                    <small className="code">{bookingCode(b.id)}</small>
                  </td>
                  <td>
                    <div className="who">
                      {b.photo && <img className="thumb" src={b.photo} alt="" width="44" height="59" loading="lazy" />}
                      <span>{b.suit}<small>{KIND.jacket} {b.jacket} · {KIND.trousers} {b.trousers}</small></span>
                    </div>
                  </td>
                  <td className="cell-date">{formatShortDate(b.event_date)}</td>
                  <td className="hide-narrow">
                    {b.fulfillment === 'delivery' ? 'Diantar' : 'Ambil di toko'}
                    <small>{formatShortDate(b.pickup_date)}</small>
                  </td>
                  <td className="cell-side">
                    <StatusBadge status={b.state} />
                    {b.needs_review && <small className="error">Perlu dicek</small>}
                    {b.request_id && <small className="request-flag">{b.request_kind === 'date' ? 'Minta ganti tanggal' : 'Minta batal'}</small>}
                  </td>
                  <td className="num hide-narrow">{formatPrice(bookingTotal(b))}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="admin-empty">
          <p>{q ? `Tidak ada pesanan yang cocok dengan “${q}”.` : 'Belum ada pesanan dengan status ini.'}</p>
          {(q || tab) && <Link className="button quiet" href="/admin/pesanan">Lihat semua pesanan</Link>}
        </div>
      )}
    </>
  );
}
