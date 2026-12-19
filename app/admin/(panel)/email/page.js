import Link from 'next/link';
import { EmailFrame } from '../../../../components/admin/email-frame.js';
import { OwnerOnly } from '../../../../components/admin/owner-only.js';
import { getSuit } from '../../../../lib/catalog.js';
import { addDays, today } from '../../../../lib/dates.js';
import {
  bookingConfirmed, depositRefunded, paymentReminder, requestAnswered, returnReminder,
} from '../../../../lib/emails.js';
import { SHOP } from '../../../../lib/options.js';
import { cancellationRefund } from '../../../../lib/requests.js';
import { SITE_URL } from '../../../../lib/seo.js';
import { getRole } from '../../../../lib/role.js';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Email' };

// A made-up booking with a real suit from the catalog, so previews look real
// on any database.
async function sampleBooking() {
  const suit = await getSuit('navy');
  const event = addDays(today(), 14);
  return {
    id: 12, name: 'Rizky Pratama',
    suit: { name: suit?.name ?? 'Navy Classic', photo: suit?.photos[0]?.url },
    sizes: [{ kind: 'jacket', size: '48' }, { kind: 'trousers', size: '32' }],
    event_date: event, pickup_date: addDays(event, -1), return_date: addDays(event, 1),
    fulfillment: 'delivery', collection: true,
    address: 'Jl. Kemang Raya No. 12, Mampang Prapatan, Jakarta Selatan',
    rental_total: suit?.rental_price ?? 325000, deposit_total: suit?.deposit ?? 300000,
    fees: SHOP.deliveryFee + SHOP.collectionFee,
    payment: { type: 'gopay' },
    hold_expires_at: new Date(Date.now() + 30 * 60_000).toISOString(),
  };
}

const EMAILS = [
  ['konfirmasi', 'Pesanan dikonfirmasi', 'Setelah pembayaran lunas.', (b) => bookingConfirmed(b)],
  ['pengingat-bayar', 'Pengingat pembayaran', '15 menit sebelum batas bayar habis.', (b) => paymentReminder(b)],
  ['ganti-tanggal-disetujui', 'Ganti tanggal disetujui', 'Saat toko menyetujui permintaan.',
    (b) => requestAnswered(b, { kind: 'date', new_event_date: addDays(b.event_date, 7) }, 'approved')],
  ['ganti-tanggal-ditolak', 'Ganti tanggal ditolak', 'Saat toko menolak permintaan.',
    (b) => requestAnswered(b, { kind: 'date', new_event_date: addDays(b.event_date, 7) }, 'declined', 'Ukuran 48 sudah disewa pada tanggal itu. Tanggal 2 minggu setelahnya masih tersedia.')],
  ['pembatalan-disetujui', 'Pembatalan disetujui', 'Saat toko menyetujui pembatalan.',
    (b) => requestAnswered(b, { kind: 'cancel', refund: cancellationRefund(b, addDays(b.event_date, -3)) }, 'approved')],
  ['pembatalan-ditolak', 'Pembatalan ditolak', 'Saat toko menolak pembatalan.',
    (b) => requestAnswered(b, { kind: 'cancel' }, 'declined')],
  ['pengingat-kembali', 'Pengingat pengembalian', 'Sehari sebelum tanggal kembali.', (b) => returnReminder(b)],
  ['deposit-kembali', 'Deposit dikembalikan', 'Setelah setelan diperiksa.',
    (b) => depositRefunded(b, [{ label: 'Cuci khusus: noda di kerah', amount: 50000 }])],
];

export default async function EmailPage({ searchParams }) {
  if (await getRole() !== 'owner') return <OwnerOnly title="Email" />;
  const params = await searchParams;
  const [key, label, when, make] = EMAILS.find(([k]) => k === params.email) ?? EMAILS[0];
  const view = ['ponsel', 'teks'].includes(params.tampilan) ? params.tampilan : 'lebar';
  // Sent emails use full addresses; the preview loads them from this site, so
  // photos show on any host.
  const email = make(await sampleBooking());
  const href = (changes) => `/admin/email?${new URLSearchParams({ email: key, tampilan: view, ...changes })}`;

  return (
    <>
      <header className="admin-head">
        <div>
          <h1>Email</h1>
          <p>Email yang dikirim ke pelanggan, dengan contoh pesanan. Pengiriman aktif setelah backend tersambung.</p>
        </div>
      </header>
      <div className="email-layout">
        <nav aria-label="Daftar email">
          <ul className="email-list">
            {EMAILS.map(([k, name, sent]) => (
              <li key={k}>
                <Link href={href({ email: k })} aria-current={k === key ? 'page' : undefined}>
                  <strong>{name}</strong><small>{sent}</small>
                </Link>
              </li>
            ))}
          </ul>
        </nav>
        <section aria-labelledby="email-title">
          <h2 id="email-title" className="sr">{label}</h2>
          <dl className="email-meta">
            <dt>Subjek</dt><dd>{email.subject}</dd>
            <dt>Pratinjau</dt><dd>{email.preheader}</dd>
            <dt>Dikirim</dt><dd>{when}</dd>
          </dl>
          <ul className="status-tabs" aria-label="Tampilan">
            {[['lebar', 'Komputer'], ['ponsel', 'Ponsel'], ['teks', 'Teks biasa']].map(([v, name]) => (
              <li key={v}><Link href={href({ tampilan: v })} aria-current={v === view ? 'page' : undefined}>{name}</Link></li>
            ))}
          </ul>
          {view === 'teks'
            ? <pre className="email-text">{email.text}</pre>
            : <div className="email-stage"><EmailFrame html={email.html.replaceAll(`${SITE_URL}/`, '/')} width={view === 'ponsel' ? 375 : '100%'} title={`Pratinjau email: ${label}`} /></div>}
        </section>
      </div>
    </>
  );
}
