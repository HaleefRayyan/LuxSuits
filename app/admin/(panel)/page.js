import Link from 'next/link';
import { QuickAction } from '../../../components/admin/quick-action.js';
import { listBookings } from '../../../lib/admin.js';
import { bookingCode, customerWhatsappUrl, effectiveStatus, KIND } from '../../../lib/admin-labels.js';
import { addDays, daysBetween, formatDate, formatShortDate, today } from '../../../lib/dates.js';
import { formatPrice } from '../../../lib/options.js';

export const dynamic = 'force-dynamic';

export const metadata = { title: 'Hari ini' };

const clock = (iso) => new Intl.DateTimeFormat('id-ID', { hour: '2-digit', minute: '2-digit', timeZone: 'Asia/Jakarta' }).format(new Date(iso));

function Task({ booking, meta, children }) {
  return (
    <li className="task">
      <div>
        <p className="task-title">
          <Link href={`/admin/pesanan/${booking.id}`}>{booking.name}</Link>
          <span className="code">{bookingCode(booking.id)}</span>
        </p>
        <p className="task-meta">
          {booking.suit} · {KIND.jacket} {booking.jacket}, {KIND.trousers} {booking.trousers}
        </p>
        {meta && <p className="task-meta">{meta}</p>}
      </div>
      {children}
    </li>
  );
}

function Group({ id, title, items, urgent, empty, render }) {
  return (
    <section id={id} className={urgent && items.length ? 'task-group urgent' : 'task-group'} aria-labelledby={`${id}-title`}>
      <div className="section-head">
        <h2 id={`${id}-title`}>{title}</h2>
        <small>{items.length}</small>
      </div>
      {items.length
        ? <ul className="tasks">{items.map((b) => <Task key={b.id} booking={b} meta={render.meta?.(b)}>{render.action(b)}</Task>)}</ul>
        : <p className="task-empty">{empty}</p>}
    </section>
  );
}

export default async function TodayPage() {
  const now = today();
  const tomorrow = addDays(now, 1);
  const bookings = (await listBookings({ status: 'active', today: now }))
    .map((b) => ({ ...b, state: effectiveStatus(b, now) }));
  // Payments needing review can belong to any booking, so they are read separately.
  const review = (await listBookings({ today: now })).filter((b) => b.needs_review);

  const late = bookings.filter((b) => b.state === 'late').sort((a, b) => a.return_date.localeCompare(b.return_date));
  const outToday = bookings.filter((b) => b.state === 'confirmed' && b.pickup_date === now);
  const pickups = outToday.filter((b) => b.fulfillment === 'pickup');
  const deliveries = outToday.filter((b) => b.fulfillment === 'delivery');
  const returns = bookings.filter((b) => b.state === 'picked_up' && b.return_date === now);
  const holds = bookings.filter((b) => b.state === 'held').sort((a, b) => a.hold_expires_at.localeCompare(b.hold_expires_at));
  const requests = bookings.filter((b) => b.request_id);
  const prepare = bookings.filter((b) => b.state === 'confirmed' && b.pickup_date === tomorrow);

  const tally = [
    ['terlambat', 'Terlambat kembali', late, true],
    ['diambil', 'Diambil', pickups],
    ['dikirim', 'Dikirim', deliveries],
    ['kembali', 'Kembali', returns],
    ['menunggu', 'Menunggu bayar', holds],
    ['permintaan', 'Permintaan', requests],
    ['dicek', 'Perlu dicek', review, true],
  ];

  const remind = (b, text) => (
    <a className="button quiet" href={customerWhatsappUrl(b.phone, text)} target="_blank" rel="noreferrer">WhatsApp</a>
  );

  return (
    <>
      <header className="admin-head">
        <div>
          <h1>Hari ini</h1>
          <p>{formatDate(now)}</p>
        </div>
        <div className="admin-head-actions">
          <Link className="button quiet" href="/admin/ketersediaan">Cek ketersediaan</Link>
          <Link className="button" href="/admin/pesanan">Semua pesanan</Link>
        </div>
      </header>

      <ul className="tally" aria-label="Ringkasan hari ini">
        {tally.map(([id, label, items, urgent]) => (
          <li key={id} className={!items.length ? 'zero' : urgent ? 'urgent' : undefined}>
            <a href={`#${id}`}><strong>{items.length}</strong><span>{label}</span></a>
          </li>
        ))}
      </ul>

      <div className="today-grid">
        <Group id="terlambat" title="Terlambat kembali" items={late} urgent empty="Tidak ada yang terlambat." render={{
          meta: (b) => {
            const days = daysBetween(b.return_date, now);
            return <span className="when late">Seharusnya kembali {formatShortDate(b.return_date)}, terlambat {days} hari</span>;
          },
          action: (b) => <Link className="button" href={`/admin/pengembalian/${b.id}`}>Cek pengembalian</Link>,
        }} />
        <Group id="dicek" title="Pembayaran perlu dicek" items={review} urgent empty="Semua pembayaran cocok." render={{
          meta: () => 'Jumlah yang dibayar tidak sama dengan tagihan.',
          action: (b) => <Link className="button quiet" href={`/admin/pesanan/${b.id}`}>Buka pesanan</Link>,
        }} />
        <Group id="permintaan" title="Permintaan pelanggan" items={requests} empty="Tidak ada permintaan yang menunggu." render={{
          meta: (b) => (b.request_kind === 'date'
            ? `Minta ganti tanggal acara dari ${formatShortDate(b.event_date)} ke ${formatShortDate(b.request_date)}`
            : `Minta batal, ${formatPrice(b.request_refund)} dikembalikan`),
          action: (b) => <Link className="button" href={`/admin/pesanan/${b.id}`}>Tinjau</Link>,
        }} />
        <Group id="diambil" title="Diambil di toko hari ini" items={pickups} empty="Tidak ada pengambilan hari ini." render={{
          meta: (b) => b.notes || null,
          action: () => <QuickAction label="Tandai diambil" done="Sudah diambil" />,
        }} />
        <Group id="dikirim" title="Dikirim hari ini" items={deliveries} empty="Tidak ada pengiriman hari ini." render={{
          meta: (b) => b.address,
          action: () => <QuickAction label="Tandai dikirim" done="Sudah dikirim" />,
        }} />
        <Group id="kembali" title="Kembali hari ini" items={returns} empty="Tidak ada pengembalian hari ini." render={{
          meta: (b) => (b.collection ? `Dijemput: ${b.address}` : 'Dikembalikan ke toko'),
          action: (b) => <Link className="button" href={`/admin/pengembalian/${b.id}`}>Cek pengembalian</Link>,
        }} />
        <Group id="menunggu" title="Menunggu pembayaran" items={holds} empty="Tidak ada pesanan yang menunggu pembayaran." render={{
          meta: (b) => {
            const minutes = Math.max(0, Math.round((Date.parse(b.hold_expires_at) - Date.now()) / 60000));
            return `Batas bayar ${clock(b.hold_expires_at)} WIB, ${minutes} menit lagi`;
          },
          action: (b) => remind(b, `Halo ${b.name}, pesanan ${bookingCode(b.id)} di LuxSuits menunggu pembayaran.`),
        }} />
        <Group id="besok" title="Disiapkan untuk besok" items={prepare} empty="Belum ada pesanan untuk besok." render={{
          meta: (b) => (b.fulfillment === 'delivery' ? `Dikirim ke ${b.address}` : 'Diambil di toko'),
          action: () => <QuickAction label="Tandai siap" done="Sudah disiapkan" quiet />,
        }} />
      </div>
    </>
  );
}
