import Link from 'next/link';
import { listCustomers } from '../../../../lib/customers.js';
import { formatShortDate, today } from '../../../../lib/dates.js';
import { formatPrice } from '../../../../lib/options.js';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Pelanggan' };

export default async function CustomersPage({ searchParams }) {
  const params = await searchParams;
  const q = typeof params.q === 'string' ? params.q.slice(0, 80) : '';
  const customers = await listCustomers({ q, today: today() });
  return (
    <>
      <header className="admin-head">
        <div>
          <h1>Pelanggan</h1>
          <p>Dikelompokkan menurut nomor WhatsApp, jadi pelanggan yang menyewa lagi tampil sekali.</p>
        </div>
      </header>
      <form className="toolbar" role="search" action="/admin/pelanggan">
        <label className="search">
          Cari pelanggan
          <input type="search" name="q" defaultValue={q} placeholder="Nama, nomor WhatsApp, atau email" />
        </label>
        <button type="submit" className="button">Cari</button>
        {q && <Link className="button quiet" href="/admin/pelanggan">Hapus pencarian</Link>}
      </form>
      <p className="results-note">{customers.length} pelanggan</p>
      {customers.length ? (
        <div className="table-wrap">
          <table className="table stack">
            <thead>
              <tr>
                <th scope="col">Pelanggan</th>
                <th scope="col" className="hide-narrow">WhatsApp</th>
                <th scope="col" className="num">Sewa</th>
                <th scope="col" className="hide-narrow">Acara terakhir</th>
                <th scope="col" className="num">Total belanja</th>
              </tr>
            </thead>
            <tbody>
              {customers.map((c) => (
                <tr key={c.key}>
                  <td>
                    <Link className="row-link" href={`/admin/pelanggan/${c.key}`}>{c.name}</Link>
                    {c.out && <small className={c.out === 'late' ? 'error' : undefined}>{c.out === 'late' ? 'Terlambat kembali' : 'Sedang menyewa'}</small>}
                  </td>
                  <td className="hide-narrow">{c.phone}</td>
                  <td className="num cell-side">{c.rentals}×</td>
                  <td className="hide-narrow">{formatShortDate(c.lastEvent)}</td>
                  <td className="num cell-date">{formatPrice(c.spent)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : <div className="admin-empty"><p>Tidak ada pelanggan yang cocok dengan “{q}”.</p></div>}
    </>
  );
}
