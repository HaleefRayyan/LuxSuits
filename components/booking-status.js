'use client';

import Link from 'next/link';
import { useActionState, useEffect, useRef, useState } from 'react';
import { lookUpBooking } from '../app/(site)/cek-pesanan/actions.js';
import { bookingCode, formatTime, KIND, PAYMENT_TYPE } from '../lib/admin-labels.js';
import { addDays, formatDate } from '../lib/dates.js';
import { formatPrice, SHOP, whatsappUrl } from '../lib/options.js';

const TITLE = {
  held: 'Menunggu pembayaran',
  confirmed: 'Setelan Anda sedang kami siapkan',
  picked_up: 'Setelan sedang Anda pakai',
  late: 'Waktunya mengembalikan setelan',
  returned: 'Sewa selesai',
  expired: 'Batas bayar sudah habis',
  cancelled: 'Pesanan dibatalkan',
};

// The step each state has reached; 5 means every step is done.
const REACHED = { confirmed: 1, picked_up: 2, late: 2, returned: 5 };
const mapUrl = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(SHOP.address)}`;

function Progress({ b }) {
  const reached = REACHED[b.state];
  if (reached === undefined) return null;
  const steps = ['Dibayar', 'Disiapkan', b.fulfillment === 'delivery' ? 'Dikirim' : 'Diambil', 'Dikembalikan', 'Deposit kembali'];
  return (
    <ol className="progress" aria-label="Tahap sewa">
      {steps.map((label, i) => (
        <li key={label} aria-current={i === reached ? 'step' : undefined} data-done={i < reached || undefined}>
          {label}{i < reached && <span className="sr"> (selesai)</span>}
        </li>
      ))}
    </ol>
  );
}

function NextSteps({ b, today }) {
  const code = bookingCode(b.id);
  const ask = (text, label = 'Tanya lewat WhatsApp') => (
    <p><a className="button quiet" href={whatsappUrl(`Halo LuxSuits, saya ${b.name}, pesanan ${code}. ${text}`)}>{label}</a></p>
  );
  const delivery = b.fulfillment === 'delivery';
  const method = PAYMENT_TYPE[b.payment?.type] ?? 'metode pembayaran awal';

  if (b.state === 'held') {
    return <>
      <p>Selesaikan pembayaran sebelum <strong>{formatTime(b.hold_expires_at)} WIB</strong>. Setelah itu setelan dilepas untuk pelanggan lain.</p>
      {ask('Saya perlu bantuan menyelesaikan pembayaran.')}
    </>;
  }
  if (b.state === 'expired') {
    return <>
      <p>Pembayaran tidak selesai tepat waktu, jadi setelan sudah kami lepas. Anda tidak dikenai biaya.</p>
      {b.suit && <p><Link className="button" href={`/suits/${b.suit.slug}?date=${b.event_date}`}>Pesan lagi</Link></p>}
    </>;
  }
  if (b.state === 'cancelled') {
    return <>
      <p>Bila ada dana yang dikembalikan, dana masuk ke {method} yang Anda pakai saat membayar.</p>
      {ask('Saya ingin bertanya tentang pembatalan.')}
    </>;
  }
  if (b.state === 'returned') {
    return <>
      <p>Terima kasih. Setelan sudah kembali dan kami periksa. Deposit dikembalikan ke {method} Anda, dikurangi biaya kerusakan atau keterlambatan bila ada.</p>
      <p><Link href="/suits">Lihat koleksi untuk acara berikutnya</Link></p>
    </>;
  }
  if (b.state === 'late') {
    return <>
      <p className="error">Setelan seharusnya kembali {formatDate(b.return_date)}.</p>
      <p>Kembalikan secepatnya ke {SHOP.address}, {SHOP.hours}. Keterlambatan bisa dipotong dari deposit.</p>
      {ask('Saya ingin mengatur pengembalian setelan.', 'Atur pengembalian lewat WhatsApp')}
    </>;
  }
  if (b.state === 'picked_up') {
    return <>
      <dl>
        <dt>Kembali</dt><dd>{formatDate(b.return_date)}</dd>
        <dt>{b.collection ? 'Kami jemput di' : 'Ke toko'}</dt>
        <dd>{b.collection ? b.address : <>{SHOP.address}<br />{SHOP.hours}</>}</dd>
      </dl>
      <p>Tidak perlu dicuci. Kembalikan jas dan celana di gantungan dan sarungnya.</p>
      {ask('Saya ingin bertanya tentang pengembalian.')}
    </>;
  }
  // confirmed
  const freeUntil = addDays(b.event_date, -7);
  return <>
    <dl>
      <dt>{delivery ? 'Diantar' : 'Ambil'}</dt><dd>{formatDate(b.pickup_date)}</dd>
      <dt>{delivery ? 'Ke alamat' : 'Di toko'}</dt>
      <dd>{delivery ? b.address : <>{SHOP.address}<br />{SHOP.hours}<br /><a href={mapUrl}>Buka peta</a></>}</dd>
      <dt>Bawa</dt><dd>Nomor pesanan {code} dan kartu identitas</dd>
    </dl>
    <p>Kecocokan ukuran kami periksa bersama Anda saat {delivery ? 'setelan diantar' : 'pengambilan'}.</p>
    <h3 className="status-sub">Ganti tanggal</h3>
    {today <= freeUntil
      ? <p>Gratis sampai {formatDate(freeUntil)}, selama setelan masih tersedia.</p>
      : <p>Batas ganti tanggal gratis sudah lewat. Hubungi kami bila perlu bantuan.</p>}
    {ask('Saya ingin mengganti tanggal acara.', 'Minta ganti tanggal')}
  </>;
}

function Summary({ b }) {
  const lines = [['Sewa', b.rental_total]];
  if (b.fees) lines.push(['Antar dan jemput', b.fees]);
  lines.push(['Deposit (dikembalikan)', b.deposit_total]);
  const total = lines.reduce((sum, [, amount]) => sum + amount, 0);
  return (
    <aside className="summary status-summary" aria-label="Ringkasan pesanan">
      {b.suit?.photo && <img className="status-photo" src={b.suit.photo} alt="" width="96" height="128" />}
      <h2>{b.suit?.name}</h2>
      <p>
        {b.sizes.map((s) => `${KIND[s.kind]} ${s.size}`).join(', ')}<br />
        Acara {formatDate(b.event_date)}
      </p>
      <table>
        <tbody>
          {lines.map(([label, amount]) => <tr key={label}><th scope="row">{label}</th><td>{formatPrice(amount)}</td></tr>)}
          <tr className="total"><th scope="row">Total</th><td>{formatPrice(total)}</td></tr>
        </tbody>
      </table>
    </aside>
  );
}

// Order code and WhatsApp number in, the customer's booking out. Reads only.
export function BookingStatus({ code }) {
  const [state, action, pending] = useActionState(lookUpBooking, { values: { code, phone: '' } });
  const [dismissed, setDismissed] = useState(null);
  const heading = useRef(null);
  const b = state.booking && state !== dismissed ? state.booking : null;

  useEffect(() => { if (state.booking || state.error) heading.current?.focus(); }, [state]);

  if (b) {
    return (
      <div className="checkout">
        <div>
          <p className="status-code">Pesanan {bookingCode(b.id)} · {b.name}</p>
          <h1 ref={heading} tabIndex={-1}>{TITLE[b.state]}</h1>
          <Progress b={b} />
          <div className="status-next"><NextSteps b={b} today={state.today} /></div>
          <p><button type="button" className="link-button" onClick={() => setDismissed(state)}>Cek pesanan lain</button></p>
        </div>
        <Summary b={b} />
      </div>
    );
  }

  return (
    <div className="lookup">
      <h1 ref={heading} tabIndex={-1}>Cek pesanan</h1>
      <p>Masukkan kode pesanan dari halaman konfirmasi dan nomor WhatsApp yang Anda pakai saat memesan.</p>
      <form action={action} noValidate>
        <label>
          Kode pesanan
          <input name="code" defaultValue={state.values.code} placeholder="LX00012" autoCapitalize="characters" autoComplete="off" spellCheck={false} required
            aria-invalid={state.error ? true : undefined} aria-describedby={state.error ? 'lookup-error' : undefined} />
        </label>
        <label>
          Nomor WhatsApp
          <input name="phone" type="tel" defaultValue={state.values.phone} placeholder="0812 3456 7890" autoComplete="tel" inputMode="tel" required
            aria-invalid={state.error ? true : undefined} aria-describedby={state.error ? 'lookup-error' : undefined} />
        </label>
        <p id="lookup-error" className="error" aria-live="polite">{state.error}</p>
        <button type="submit" className="button" disabled={pending}>{pending ? 'Mencari…' : 'Lihat pesanan'}</button>
      </form>
      <p className="muted">Lupa kode pesanan? <a href={whatsappUrl('Halo LuxSuits, saya lupa kode pesanan saya.')}>Tanya lewat WhatsApp</a>.</p>
    </div>
  );
}
