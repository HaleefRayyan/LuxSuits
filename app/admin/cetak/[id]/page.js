import Link from 'next/link';
import { notFound } from 'next/navigation';
import { PrintButton } from '../../../../components/admin/print-button.js';
import { getBooking } from '../../../../lib/admin.js';
import { bookingCode, bookingFees, KIND } from '../../../../lib/admin-labels.js';
import { formatDate } from '../../../../lib/dates.js';
import { formatPrice, SHOP } from '../../../../lib/options.js';

export const dynamic = 'force-dynamic';

export async function generateMetadata({ params }) {
  const { id } = await params;
  return { title: `Serah terima ${/^\d+$/.test(id) ? bookingCode(id) : ''}` };
}

const CHECKS = ['Kancing lengkap', 'Tidak ada noda', 'Tidak sobek atau lepas jahitan', 'Gantungan dan sarung'];

function Signatures({ title }) {
  return (
    <section className="sheet-block">
      <h2>{title}</h2>
      <div className="sheet-signs">
        {['Staf toko', 'Pelanggan'].map((who) => (
          <div key={who}><span className="sheet-line" /><p>{who}</p></div>
        ))}
        <div><span className="sheet-line" /><p>Tanggal dan jam</p></div>
      </div>
    </section>
  );
}

// One A4 page per booking: what goes out, its condition, and signatures at
// hand-over and at return.
export default async function HandOverSheet({ params }) {
  const { id } = await params;
  const b = await getBooking(id);
  if (!b) notFound();
  const delivery = b.fulfillment === 'delivery';
  const fees = bookingFees(b);

  return (
    <div className="sheet">
      <div className="sheet-tools">
        <Link className="button quiet" href={`/admin/pesanan/${b.id}`}>← Kembali ke pesanan</Link>
        <PrintButton />
      </div>
      <article className="sheet-page">
        <header className="sheet-head">
          <span className="logo">LUX<i aria-hidden="true" />SUITS</span>
          <div>
            <h1>Lembar serah terima</h1>
            <p className="sheet-code">{bookingCode(b.id)}</p>
          </div>
        </header>

        <div className="sheet-grid">
          <dl>
            <dt>Pelanggan</dt><dd>{b.name}</dd>
            <dt>WhatsApp</dt><dd>{b.phone}</dd>
            {delivery && <><dt>Alamat</dt><dd>{b.address}</dd></>}
          </dl>
          <dl>
            <dt>{delivery ? 'Dikirim' : 'Diambil'}</dt><dd>{formatDate(b.pickup_date)}</dd>
            <dt>Acara</dt><dd>{formatDate(b.event_date)}</dd>
            <dt>Kembali</dt><dd>{formatDate(b.return_date)}{b.collection ? ', kami jemput' : ', ke toko'}</dd>
          </dl>
        </div>

        <section className="sheet-block">
          <h2>{b.items[0]?.suit}</h2>
          <table className="sheet-table">
            <thead>
              <tr>
                <th scope="col">Barang</th><th scope="col">Kode</th>
                <th scope="col">Saat keluar</th><th scope="col">Saat kembali</th>
              </tr>
            </thead>
            <tbody>
              {b.items.map((g) => (
                <tr key={g.id}>
                  <th scope="row">{KIND[g.kind]} {g.size}</th>
                  <td className="sheet-mono">{g.code}</td>
                  <td><ul className="sheet-checks">{CHECKS.map((c) => <li key={c}>{c}</li>)}</ul></td>
                  <td><ul className="sheet-checks">{CHECKS.map((c) => <li key={c}>{c}</li>)}</ul></td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>

        <div className="sheet-grid">
          <section className="sheet-block">
            <h2>Pembayaran</h2>
            <dl>
              <dt>Sewa</dt><dd>{formatPrice(b.rental_total)}</dd>
              {fees > 0 && <><dt>Antar dan jemput</dt><dd>{formatPrice(fees)}</dd></>}
              <dt>Deposit</dt><dd>{formatPrice(b.deposit_total)}, dikembalikan</dd>
            </dl>
          </section>
          <section className="sheet-block">
            <h2>Catatan</h2>
            {b.notes && <p>{b.notes}</p>}
            <span className="sheet-line" /><span className="sheet-line" />
          </section>
        </div>

        <Signatures title={delivery ? 'Diserahkan ke pelanggan' : 'Diambil pelanggan'} />
        <Signatures title="Dikembalikan" />

        <p className="sheet-foot">
          Setelan tidak perlu dicuci sebelum dikembalikan. Keterlambatan dan perbaikan dipotong dari deposit sesuai syarat sewa. {SHOP.address} · {SHOP.hours}
        </p>
      </article>
    </div>
  );
}
