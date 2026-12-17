import Link from 'next/link';
import { notFound } from 'next/navigation';
import { CustomerNote } from '../../../../../components/admin/customer-note.js';
import { StatusBadge } from '../../../../../components/admin/status-badge.js';
import { bookingCode, bookingTotal, customerWhatsappUrl, KIND } from '../../../../../lib/admin-labels.js';
import { getCustomer } from '../../../../../lib/customers.js';
import { formatShortDate, today } from '../../../../../lib/dates.js';
import { formatPrice } from '../../../../../lib/options.js';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Pelanggan' };

export default async function CustomerPage({ params }) {
  const { key } = await params;
  const c = await getCustomer(key, today());
  if (!c) notFound();
  return (
    <>
      <p className="crumb"><Link href="/admin/pelanggan">← Semua pelanggan</Link></p>
      <header className="admin-head">
        <div>
          <h1>{c.name}</h1>
          <p>{c.rentals} kali sewa · total belanja {formatPrice(c.spent)}</p>
        </div>
        <div className="admin-head-actions">
          <a className="button" href={customerWhatsappUrl(c.phone, `Halo ${c.name}, `)} target="_blank" rel="noreferrer">WhatsApp</a>
        </div>
      </header>
      <div className="detail-grid">
        <section className="block" aria-labelledby="hist-title">
          <h2 id="hist-title">Riwayat sewa</h2>
          <div className="table-wrap">
            <table className="table stack">
              <thead>
                <tr>
                  <th scope="col">Pesanan</th>
                  <th scope="col">Setelan</th>
                  <th scope="col" className="hide-narrow">Acara</th>
                  <th scope="col">Status</th>
                  <th scope="col" className="num hide-narrow">Total</th>
                </tr>
              </thead>
              <tbody>
                {c.bookings.map((b) => (
                  <tr key={b.id}>
                    <td><Link className="row-link" href={`/admin/pesanan/${b.id}`}>{bookingCode(b.id)}</Link></td>
                    <td>{b.suit}<small>{KIND.jacket} {b.jacket} · {KIND.trousers} {b.trousers}</small></td>
                    <td className="hide-narrow">{formatShortDate(b.event_date)}</td>
                    <td className="cell-side"><StatusBadge status={b.state} /></td>
                    <td className="num hide-narrow">{formatPrice(bookingTotal(b))}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
        <div className="side-stack">
          <section className="block" aria-labelledby="contact-title">
            <h2 id="contact-title">Kontak</h2>
            <dl>
              <dt>WhatsApp</dt><dd>{c.phone}</dd>
              <dt>Email</dt><dd><a href={`mailto:${c.email}`}>{c.email}</a></dd>
              {c.sizes && <><dt>Ukuran terakhir</dt><dd>{KIND.jacket} {c.sizes.jacket}, {KIND.trousers} {c.sizes.trousers}</dd></>}
            </dl>
          </section>
          <section className="block" aria-labelledby="note-title">
            <h2 id="note-title">Catatan staf</h2>
            <CustomerNote />
          </section>
        </div>
      </div>
    </>
  );
}
