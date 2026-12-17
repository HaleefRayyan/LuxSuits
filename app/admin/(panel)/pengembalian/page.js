import Link from 'next/link';
import { StatusBadge } from '../../../../components/admin/status-badge.js';
import { listBookings } from '../../../../lib/admin.js';
import { bookingCode, effectiveStatus, KIND } from '../../../../lib/admin-labels.js';
import { daysBetween, formatShortDate, today } from '../../../../lib/dates.js';
import { formatPrice } from '../../../../lib/options.js';

export const dynamic = 'force-dynamic';

export const metadata = { title: 'Pengembalian' };

function due(returnDate, now) {
  const days = daysBetween(now, returnDate);
  if (days < 0) return <span className="when late">Terlambat {-days} hari</span>;
  if (days === 0) return <span className="when">Hari ini</span>;
  if (days === 1) return <span className="when">Besok</span>;
  return <span>{formatShortDate(returnDate)}</span>;
}

export default async function ReturnsPage() {
  const now = today();
  const out = (await listBookings({ status: 'picked_up', today: now }))
    .map((b) => ({ ...b, state: effectiveStatus(b, now) }))
    .sort((a, b) => a.return_date.localeCompare(b.return_date));
  const done = (await listBookings({ status: 'returned', today: now, limit: 10 }));

  return (
    <>
      <header className="admin-head">
        <div>
          <h1>Pengembalian</h1>
          <p>Setelan yang sedang disewa, urut dari yang harus kembali paling awal. Cek setiap barang sebelum deposit dikembalikan.</p>
        </div>
      </header>

      <section className="admin-section" aria-labelledby="out-title">
        <div className="section-head"><h2 id="out-title">Sedang disewa</h2><small className="muted">{out.length} pesanan</small></div>
        {out.length ? (
          <div className="table-wrap">
            <table className="table stack">
              <thead>
                <tr>
                  <th scope="col">Pelanggan</th>
                  <th scope="col">Setelan</th>
                  <th scope="col">Kembali</th>
                  <th scope="col" className="hide-narrow">Cara kembali</th>
                  <th scope="col" className="num hide-narrow">Deposit</th>
                  <th scope="col"><span className="sr">Tindakan</span></th>
                </tr>
              </thead>
              <tbody>
                {out.map((b) => (
                  <tr key={b.id}>
                    <td><Link href={`/admin/pesanan/${b.id}`}><strong>{b.name}</strong></Link><small className="code">{bookingCode(b.id)}</small></td>
                    <td>{b.suit}<small>{KIND.jacket} {b.jacket} · {KIND.trousers} {b.trousers}</small></td>
                    <td className="cell-side">{due(b.return_date, now)}</td>
                    <td className="hide-narrow">{b.collection ? 'Kami jemput' : 'Ke toko'}</td>
                    <td className="num hide-narrow">{formatPrice(b.deposit_total)}</td>
                    <td className="num cell-action"><Link className="button" href={`/admin/pengembalian/${b.id}`}>Cek pengembalian</Link></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : <p className="task-empty">Tidak ada setelan yang sedang disewa.</p>}
      </section>

      <section className="admin-section" aria-labelledby="done-title">
        <div className="section-head"><h2 id="done-title">Baru selesai</h2></div>
        {done.length ? (
          <div className="table-wrap">
            <table className="table stack">
              <thead>
                <tr>
                  <th scope="col">Pelanggan</th>
                  <th scope="col">Setelan</th>
                  <th scope="col" className="hide-narrow">Kembali</th>
                  <th scope="col">Status</th>
                </tr>
              </thead>
              <tbody>
                {done.map((b) => (
                  <tr key={b.id}>
                    <td><Link className="row-link" href={`/admin/pesanan/${b.id}`}>{b.name}</Link><small className="code">{bookingCode(b.id)}</small></td>
                    <td>{b.suit}</td>
                    <td className="hide-narrow">{formatShortDate(b.return_date)}</td>
                    <td className="cell-side"><StatusBadge status="returned" /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : <p className="task-empty">Belum ada pengembalian.</p>}
      </section>
    </>
  );
}
