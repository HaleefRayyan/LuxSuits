'use client';

import Link from 'next/link';
import { useId, useRef, useState } from 'react';
import {
  bookingCode, bookingFees, bookingTotal, customerWhatsappUrl, formatTime, KIND, PAYMENT, PAYMENT_TYPE,
} from '../../lib/admin-labels.js';
import { addDays, daysBetween, formatDate, formatShortDate } from '../../lib/dates.js';
import { formatPrice, SHOP } from '../../lib/options.js';
import { StatusBadge } from './status-badge.js';

function initialHistory(b) {
  const events = [{ at: b.created_at, text: 'Pesanan dibuat di situs' }];
  for (const p of b.payments) {
    const method = PAYMENT_TYPE[p.payment_type] ?? p.payment_type;
    if (p.status === 'paid') events.push({ at: p.updated_at, text: `Pembayaran lunas lewat ${method}` });
    if (p.status === 'failed') events.push({ at: p.updated_at, text: 'Pembayaran gagal' });
    if (p.status === 'refunded') events.push({ at: p.updated_at, text: 'Pembayaran dikembalikan' });
  }
  if (b.state === 'expired') events.push({ at: b.hold_expires_at, text: 'Batas bayar habis' });
  if (['picked_up', 'late', 'returned'].includes(b.state)) {
    events.push({ day: b.pickup_date, text: b.fulfillment === 'delivery' ? 'Dikirim ke pelanggan' : 'Diambil di toko' });
  }
  if (b.state === 'returned') events.push({ day: b.return_date, text: 'Dikembalikan dan dicek' });
  if (b.state === 'cancelled') events.push({ text: 'Pesanan dibatalkan' });
  return events;
}

function Dialog({ dialog, title, children, onSubmit, submit, danger }) {
  const id = useId();
  return (
    <dialog ref={dialog} className="panel" aria-labelledby={id} onClick={(e) => e.target === dialog.current && dialog.current.close()}>
      <form className="panel-body" onSubmit={(e) => { e.preventDefault(); onSubmit(new FormData(e.currentTarget)); dialog.current.close(); }}>
        <h2 id={id}>{title}</h2>
        {children}
        <div className="panel-actions">
          <button type="button" className="button quiet" onClick={() => dialog.current.close()}>Kembali</button>
          <button type="submit" className={danger ? 'button danger' : 'button'}>{submit}</button>
        </div>
      </form>
    </dialog>
  );
}

// Booking detail. Frontend only: actions change this page until it is reloaded.
export function BookingView({ booking, today, role }) {
  const [b, setB] = useState(booking);
  const [history, setHistory] = useState(() => initialHistory(booking));
  const [message, setMessage] = useState('');
  const [newDate, setNewDate] = useState(booking.event_date);
  const dateDialog = useRef(null);
  const cancelDialog = useRef(null);

  const fees = bookingFees(b);
  const total = bookingTotal(b);
  const payment = b.payments.at(-1);
  const delivery = b.fulfillment === 'delivery';
  const daysToEvent = daysBetween(today, b.event_date);
  const reviewNeeded = payment?.needs_review;
  // Cancelling a paid booking issues a refund: owners only.
  const canCancel = role === 'owner' || payment?.status !== 'paid';
  const cancel = canCancel
    ? <button type="button" className="button danger" onClick={() => cancelDialog.current.showModal()}>Batalkan pesanan</button>
    : <p className="hint-text">Pembatalan pesanan yang sudah dibayar dilakukan oleh pemilik.</p>;

  function record(text, changes, note) {
    setB((current) => ({ ...current, ...changes }));
    setHistory((h) => [...h, { at: new Date().toISOString(), text, staff: true }]);
    setMessage(note ?? text);
  }

  const remind = (text) => (
    <a className="button quiet" href={customerWhatsappUrl(b.phone, text)} target="_blank" rel="noreferrer">Kirim WhatsApp</a>
  );

  let actions;
  if (b.state === 'held') {
    actions = <>
      {remind(`Halo ${b.name}, pesanan ${bookingCode(b.id)} di LuxSuits menunggu pembayaran. Selesaikan sebelum ${formatTime(b.hold_expires_at)} WIB agar setelan tetap kami simpan.`)}
      {cancel}
    </>;
  } else if (b.state === 'confirmed') {
    actions = <>
      <button type="button" className="button" disabled={reviewNeeded} onClick={() => record(delivery ? 'Dikirim ke pelanggan' : 'Diambil di toko', { state: 'picked_up' })}>
        {delivery ? 'Tandai dikirim' : 'Tandai diambil'}
      </button>
      {reviewNeeded && <p className="hint-text">Cek pembayaran dulu sebelum setelan diserahkan.</p>}
      <button type="button" className="button quiet" onClick={() => { setNewDate(b.event_date); dateDialog.current.showModal(); }}>Ubah tanggal acara</button>
      {cancel}
    </>;
  } else if (b.state === 'picked_up' || b.state === 'late') {
    actions = <>
      <Link className="button" href={`/admin/pengembalian/${b.id}`}>Cek pengembalian</Link>
      {remind(b.state === 'late'
        ? `Halo ${b.name}, setelan ${b.items[0]?.suit} seharusnya kembali ${formatDate(b.return_date)}. Kapan bisa dikembalikan?`
        : `Halo ${b.name}, pengingat: setelan ${b.items[0]?.suit} kembali ${formatDate(b.return_date)}. Terima kasih.`)}
    </>;
  }

  const dateChangeFree = daysToEvent >= 7;

  return (
    <>
      <p className="crumb"><Link href="/admin/pesanan">← Semua pesanan</Link></p>
      <header className="admin-head">
        <div>
          <h1>{b.name}</h1>
          <div className="status-line">
            <StatusBadge status={b.state} />
            {reviewNeeded && <span className="badge review">Pembayaran perlu dicek</span>}
            <span className="code">{bookingCode(b.id)}</span>
            <span className="muted">Dibuat {formatTime(b.created_at)}</span>
          </div>
        </div>
      </header>

      <p className="status-message" data-tone="done" aria-live="polite" hidden={!message}>{message}</p>

      <div className="detail-grid">
        <div>
          {reviewNeeded && (
            <div className="alert block-gap">
              <p><strong>Jumlah pembayaran tidak cocok.</strong> Midtrans mencatat {formatPrice(payment.amount)}, tagihan {formatPrice(total)}. Cek transaksi {payment.order_id} di dasbor Midtrans sebelum setelan diserahkan.</p>
            </div>
          )}

          <section className="block" aria-labelledby="suit-title">
            <h2 id="suit-title">Setelan</h2>
            <div className="garments">
              {b.items[0]?.photo && <img className="thumb" src={b.items[0].photo} alt="" width="88" height="117" />}
              <div>
                <Link href={`/admin/setelan/${b.items[0]?.slug}`}><strong>{b.items[0]?.suit}</strong></Link>
                <ul>
                  {b.items.map((g) => (
                    <li key={g.id}><span>{KIND[g.kind]} {g.size}</span><span className="muted">{g.code}</span></li>
                  ))}
                </ul>
              </div>
            </div>
          </section>

          <section className="block" aria-labelledby="dates-title">
            <h2 id="dates-title">Jadwal</h2>
            <dl>
              <dt>{delivery ? 'Dikirim' : 'Diambil'}</dt><dd>{formatDate(b.pickup_date)}</dd>
              <dt>Acara</dt><dd>{formatDate(b.event_date)}</dd>
              <dt>Kembali</dt>
              <dd>
                {formatDate(b.return_date)}
                {b.state === 'late' && <span className="error"> · terlambat {daysBetween(b.return_date, today)} hari</span>}
              </dd>
              <dt>Bisa disewa lagi</dt><dd>{formatDate(addDays(b.return_date, 3))}<small className="hint-text"> setelah dicuci dan dirapikan</small></dd>
            </dl>
          </section>

          <section className="block" aria-labelledby="pay-title">
            <h2 id="pay-title">Pembayaran</h2>
            <table className="money">
              <tbody>
                <tr><th scope="row">Sewa</th><td>{formatPrice(b.rental_total)}</td></tr>
                {delivery && <tr><th scope="row">Antar</th><td>{formatPrice(SHOP.deliveryFee)}</td></tr>}
                {delivery && b.collection && <tr><th scope="row">Jemput kembali</th><td>{formatPrice(SHOP.collectionFee)}</td></tr>}
                <tr><th scope="row">Deposit</th><td>{formatPrice(b.deposit_total)}</td></tr>
                <tr className="total"><th scope="row">Total</th><td>{formatPrice(b.rental_total + fees + b.deposit_total)}</td></tr>
              </tbody>
            </table>
            {payment && (
              <dl className="block-gap">
                <dt>Status</dt><dd>{PAYMENT[payment.status]}</dd>
                <dt>Metode</dt><dd>{PAYMENT_TYPE[payment.payment_type] ?? 'Belum dipilih'}</dd>
                <dt>ID Midtrans</dt><dd>{payment.order_id}</dd>
              </dl>
            )}
          </section>

          {b.notes && (
            <section className="block" aria-labelledby="notes-title">
              <h2 id="notes-title">Catatan</h2>
              <div className="note"><p>{b.notes}</p></div>
            </section>
          )}
        </div>

        <div className="side-stack">
          <section className="block" aria-labelledby="actions-title">
            <h2 id="actions-title">Tindakan</h2>
            {actions ? <div className="actions">{actions}</div> : <p className="muted">Pesanan ini sudah selesai. Tidak ada tindakan lagi.</p>}
          </section>

          <section className="block" aria-labelledby="customer-title">
            <h2 id="customer-title">Pelanggan</h2>
            <dl>
              <dt>WhatsApp</dt><dd><a href={customerWhatsappUrl(b.phone, `Halo ${b.name}, `)} target="_blank" rel="noreferrer">{b.phone}</a></dd>
              <dt>Email</dt><dd><a href={`mailto:${b.email}`}>{b.email}</a></dd>
              <dt>{delivery ? 'Diantar ke' : 'Pengambilan'}</dt>
              <dd>{delivery ? b.address : 'Ambil di toko'}</dd>
              {delivery && <><dt>Pengembalian</dt><dd>{b.collection ? 'Kami jemput' : 'Diantar pelanggan'}</dd></>}
            </dl>
          </section>

          <section className="block" aria-labelledby="history-title">
            <h2 id="history-title">Riwayat</h2>
            <ol className="history">
              {history.map((e, i) => (
                <li key={i}>
                  <p>{e.text}</p>
                  {(e.at || e.day) && <time dateTime={e.at ?? e.day}>{e.at ? formatTime(e.at) : formatShortDate(e.day)}{e.staff ? ' · Staf toko' : ''}</time>}
                </li>
              ))}
            </ol>
          </section>
        </div>
      </div>

      <Dialog dialog={dateDialog} title="Ubah tanggal acara" submit="Simpan tanggal" onSubmit={(data) => {
        const date = data.get('date');
        if (!date || date === b.event_date) return;
        record(`Tanggal acara diubah ke ${formatShortDate(date)}`, {
          event_date: date, pickup_date: addDays(date, -1), return_date: addDays(date, 1),
        });
      }}>
        <label>
          Tanggal acara baru
          <input type="date" name="date" required min={addDays(today, 2)} value={newDate} onChange={(e) => setNewDate(e.target.value)} />
        </label>
        <p className="hint" aria-live="polite">
          {newDate && newDate !== b.event_date
            ? `${delivery ? 'Dikirim' : 'Diambil'} ${formatShortDate(addDays(newDate, -1))}, kembali ${formatShortDate(addDays(newDate, 1))}. `
            : ''}
          {dateChangeFree
            ? 'Masih gratis: acara lebih dari 7 hari lagi.'
            : 'Acara kurang dari 7 hari lagi, jadi perubahan tidak lagi gratis menurut syarat sewa.'}
        </p>
      </Dialog>

      <Dialog dialog={cancelDialog} title={`Batalkan ${bookingCode(b.id)}?`} submit="Batalkan pesanan" danger onSubmit={(data) => {
        const refund = Number(data.get('refund') || 0);
        record('Pesanan dibatalkan', { state: 'cancelled' },
          refund ? `Pesanan dibatalkan. ${formatPrice(refund)} dikembalikan lewat Midtrans.` : 'Pesanan dibatalkan.');
      }}>
        <p className="hint">Setelan akan tersedia lagi untuk tanggal ini.</p>
        {payment?.status === 'paid' && (
          <label>
            Jumlah dikembalikan (Rp)
            <input type="number" name="refund" min="0" max={payment.amount} step="1000" defaultValue={payment.amount} inputMode="numeric" />
            <span className="hint-text">Dibayar {formatPrice(payment.amount)}. {dateChangeFree ? 'Acara lebih dari 7 hari lagi.' : 'Acara kurang dari 7 hari lagi: pengembalian sebagian.'}</span>
          </label>
        )}
      </Dialog>
    </>
  );
}
