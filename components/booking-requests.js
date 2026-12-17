'use client';

import { useId, useState, useTransition } from 'react';
import { checkNewDate, sendRequest } from '../app/(site)/cek-pesanan/actions.js';
import { bookingCode, formatTime, KIND, PAYMENT_TYPE } from '../lib/admin-labels.js';
import { addDays, earliestEvent, formatDate, formatShortDate } from '../lib/dates.js';
import { formatPrice, whatsappUrl } from '../lib/options.js';
import { cancellationRefund, freeUntil, isFree } from '../lib/requests.js';

function Sent({ request, method }) {
  return (
    <div className="request-sent" role="status">
      <p><strong>Permintaan terkirim, menunggu konfirmasi toko.</strong></p>
      <p>
        {request.kind === 'date'
          ? <>Ganti tanggal acara ke {formatDate(request.new_event_date)}.</>
          : <>Pembatalan pesanan. {formatPrice(request.refund_amount)} kembali ke {method} setelah disetujui.</>}
      </p>
      <p className="muted">Dikirim {formatTime(request.created_at)}. Kami kabari lewat WhatsApp.</p>
    </div>
  );
}

function DateChange({ b, values, onSent, onClose }) {
  const [date, setDate] = useState('');
  const [result, setResult] = useState(null);
  const [checking, startCheck] = useTransition();
  const [sending, startSend] = useTransition();
  const id = useId();
  const sizes = b.sizes.map((s) => `${KIND[s.kind].toLowerCase()} ${s.size}`).join(' dan ');
  const delivery = b.fulfillment === 'delivery';

  function check(value) {
    setDate(value);
    setResult(null);
    if (!value) return;
    startCheck(async () => setResult({ ...(await checkNewDate({ ...values, date: value })), asked: value }));
  }

  function send() {
    startSend(async () => {
      const answer = await sendRequest({ ...values, kind: 'date', date });
      if (answer.request) onSent(answer.request);
      else setResult({ error: answer.error, asked: date });
    });
  }

  const current = result?.asked === date ? result : null;
  return (
    <div className="request-form">
      <label>
        Tanggal acara baru
        <input type="date" value={date} min={earliestEvent()} max={addDays(earliestEvent(), 365)}
          onChange={(e) => check(e.target.value)} aria-describedby={`${id}-result`} />
      </label>
      <div id={`${id}-result`} className="request-result" aria-live="polite">
        {checking && <p className="muted">Memeriksa ukuran Anda…</p>}
        {current?.error && <p className="error">{current.error}</p>}
        {current?.available && (
          <p>
            <strong>Tersedia.</strong> {sizes[0].toUpperCase() + sizes.slice(1)} masih ada pada tanggal itu.
            {' '}{delivery ? 'Diantar' : 'Ambil'} {formatShortDate(addDays(date, -1))}, kembali {formatShortDate(addDays(date, 1))}. Tanpa biaya.
          </p>
        )}
        {current?.available === false && (
          <>
            <p className="error">Ukuran Anda sudah disewa pada tanggal itu.</p>
            {current.nearest.length ? (
              <>
                <p>Tanggal terdekat yang masih tersedia:</p>
                <ul className="date-picks">
                  {current.nearest.map((d) => (
                    <li key={d}><button type="button" className="button quiet" onClick={() => check(d)}>{formatShortDate(d)}</button></li>
                  ))}
                </ul>
              </>
            ) : (
              <p>Tidak ada tanggal lain yang tersedia dalam dua minggu. <a href={whatsappUrl(`Halo LuxSuits, saya ${b.name}, pesanan ${bookingCode(b.id)}. Saya ingin mengganti tanggal acara.`)}>Tanya lewat WhatsApp</a></p>
            )}
          </>
        )}
      </div>
      <div className="request-actions">
        <button type="button" className="button" disabled={!current?.available || sending} onClick={send}>
          {sending ? 'Mengirim…' : 'Kirim permintaan'}
        </button>
        <button type="button" className="link-button" onClick={onClose}>Batal</button>
      </div>
    </div>
  );
}

function Cancel({ b, values, today, method, onSent, onClose }) {
  const [error, setError] = useState('');
  const [sending, startSend] = useTransition();
  const refund = cancellationRefund(b, today);
  const rows = [
    ['Sewa', refund.rental],
    ...(refund.fees ? [['Antar dan jemput', refund.fees]] : []),
    ['Deposit', refund.deposit],
  ];

  function send(data) {
    startSend(async () => {
      const answer = await sendRequest({ ...values, kind: 'cancel', reason: data.get('reason') });
      if (answer.request) onSent(answer.request);
      else setError(answer.error);
    });
  }

  return (
    <form className="request-form" action={send}>
      <p>
        {refund.early
          ? 'Acara masih 7 hari lagi atau lebih, jadi semua pembayaran kembali.'
          : `Acara kurang dari 7 hari lagi, jadi sewa kembali separuh. ${formatPrice(refund.kept)} tidak dikembalikan.`}
      </p>
      <table className="refund-table">
        <caption className="sr">Dana yang dikembalikan</caption>
        <tbody>
          {rows.map(([label, amount]) => <tr key={label}><th scope="row">{label}</th><td>{formatPrice(amount)}</td></tr>)}
          <tr className="total"><th scope="row">Dikembalikan</th><td>{formatPrice(refund.total)}</td></tr>
        </tbody>
      </table>
      <p className="muted">Dana kembali ke {method} setelah toko menyetujui pembatalan.</p>
      <label>
        Alasan <span className="muted">(tidak wajib)</span>
        <textarea name="reason" rows="2" maxLength={500} />
      </label>
      {error && <p className="error" role="alert">{error}</p>}
      <div className="request-actions">
        <button type="submit" className="button danger" disabled={sending}>{sending ? 'Mengirim…' : 'Kirim pembatalan'}</button>
        <button type="button" className="link-button" onClick={onClose}>Kembali</button>
      </div>
    </form>
  );
}

// Date-change and cancellation requests for a confirmed booking.
export function BookingRequests({ b, today, values }) {
  const [mode, setMode] = useState(null);
  const [sent, setSent] = useState(b.request);
  const method = PAYMENT_TYPE[b.payment?.type] ?? 'metode pembayaran awal';
  const free = isFree(b.event_date, today);
  const ask = whatsappUrl(`Halo LuxSuits, saya ${b.name}, pesanan ${bookingCode(b.id)}. Saya ingin mengganti tanggal acara.`);

  if (sent) return <Sent request={sent} method={method} />;

  const toggle = (next) => (
    <button type="button" className="button quiet" aria-expanded={mode === next} onClick={() => setMode(mode === next ? null : next)}>
      {next === 'date' ? 'Ganti tanggal' : 'Batalkan pesanan'}
    </button>
  );

  return (
    <div className="requests">
      <p>
        {free
          ? <>Ganti tanggal gratis sampai {formatDate(freeUntil(b.event_date))}, selama ukuran Anda masih tersedia.</>
          : 'Batas ganti tanggal gratis sudah lewat.'}
      </p>
      <div className="request-actions">{toggle('date')}{toggle('cancel')}</div>
      {mode === 'date' && (free
        ? <DateChange b={b} values={values} onSent={setSent} onClose={() => setMode(null)} />
        : (
          <div className="request-form">
            <p>Tanggal hanya bisa diganti dengan bantuan toko, dan mungkin ada biaya. Hubungi kami lewat WhatsApp.</p>
            <p><a className="button" href={ask}>Tanya lewat WhatsApp</a></p>
          </div>
        ))}
      {mode === 'cancel' && <Cancel b={b} values={values} today={today} method={method} onSent={setSent} onClose={() => setMode(null)} />}
    </div>
  );
}
