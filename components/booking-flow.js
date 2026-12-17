'use client';

import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';
import { bookingCode } from '../lib/admin-labels.js';
import { priceLines, validateDelivery, validateDetails } from '../lib/booking.js';
import { addDays, formatDate } from '../lib/dates.js';
import { formatPrice, SHOP, toQuery, whatsappUrl } from '../lib/options.js';

const STEPS = ['Data Anda', 'Ambil atau antar', 'Periksa', 'Bayar'];
const EMPTY = { name: '', phone: '', email: '', method: 'pickup', area: 'in', address: '', collection: false };

function Field({ label, error, name, ...props }) {
  return (
    <label>
      {label}
      <input name={name} aria-invalid={error ? true : undefined} aria-describedby={error ? `${name}-error` : undefined} {...props} />
      {error && <span id={`${name}-error`} className="error">{error}</span>}
    </label>
  );
}

function Countdown({ endsAt, onEnd }) {
  const [left, setLeft] = useState(() => Math.max(0, endsAt - Date.now()));
  const end = useRef(onEnd);
  useEffect(() => { end.current = onEnd; });
  useEffect(() => {
    const timer = setInterval(() => {
      const next = Math.max(0, endsAt - Date.now());
      setLeft(next);
      if (next === 0) { clearInterval(timer); end.current(); }
    }, 1000);
    return () => clearInterval(timer);
  }, [endsAt]);
  const seconds = Math.ceil(left / 1000);
  return <strong className="count">{Math.floor(seconds / 60)}.{String(seconds % 60).padStart(2, '0')}</strong>;
}

// Frontend only: payment is simulated and nothing is saved on a server.
export function BookingFlow({ suit, date, jacket, trousers }) {
  const [step, setStep] = useState(0);
  const [form, setForm] = useState(EMPTY);
  const [errors, setErrors] = useState({});
  const [agreed, setAgreed] = useState(false);
  const [payment, setPayment] = useState({ status: 'idle' });
  const heading = useRef(null);
  const formElement = useRef(null);
  const moved = useRef(false);

  // Details survive a reload within this browser tab.
  useEffect(() => {
    try {
      const saved = JSON.parse(sessionStorage.getItem('sewa'));
      if (saved) setForm((f) => ({ ...f, ...saved }));
    } catch { /* nothing usable saved */ }
  }, []);

  useEffect(() => {
    if (!moved.current) return;
    heading.current?.focus();
    window.scrollTo({ top: 0, behavior: 'instant' });
  }, [step, payment.status]);

  useEffect(() => {
    if (Object.keys(errors).length > 0) formElement.current?.querySelector('[aria-invalid]')?.focus();
  }, [errors]);

  const set = (name, value) => setForm((f) => {
    const next = { ...f, [name]: value };
    sessionStorage.setItem('sewa', JSON.stringify(next));
    return next;
  });
  const text = (name) => ({ name, value: form[name], error: errors[name], onChange: (e) => set(name, e.target.value) });
  const go = (next) => { moved.current = true; setErrors({}); setStep(next); };

  function submit(event) {
    event.preventDefault();
    if (step === 0 || step === 1) {
      const found = step === 0 ? validateDetails(form) : validateDelivery(form);
      if (Object.keys(found).length > 0) setErrors(found);
      else go(step + 1);
    } else if (!agreed) {
      setErrors({ agreed: 'Setujui syarat sewa untuk melanjutkan.' });
    } else {
      setPayment({ status: 'open', endsAt: Date.now() + SHOP.holdMinutes * 60_000 });
      go(3);
    }
  }

  function simulate(status) {
    moved.current = true;
    setPayment((p) => ({ ...p, status: 'processing' }));
    setTimeout(() => setPayment((p) => ({
      ...p, status, number: p.number ?? bookingCode(Math.floor(Math.random() * 1e5)),
    })), 900);
  }

  const { lines, total } = priceLines(suit, form);
  const pickup = formatDate(addDays(date, -1));
  const back = formatDate(addDays(date, 1));
  const handover = form.method === 'delivery' ? `Diantar ${pickup}` : `Ambil ${pickup}`;

  const summary = (
    <aside className="summary" aria-label="Ringkasan sewa">
      <h2>{suit.name}</h2>
      <p>Jas {jacket}, celana {trousers}<br />Acara {formatDate(date)}<br />{handover}<br />Kembali {back}</p>
      <table>
        <tbody>
          {lines.map(([label, amount]) => <tr key={label}><th scope="row">{label}</th><td>{formatPrice(amount)}</td></tr>)}
          <tr className="total"><th scope="row">Total</th><td>{formatPrice(total)}</td></tr>
        </tbody>
      </table>
    </aside>
  );

  if (payment.status === 'paid') {
    return (
      <div className="narrow">
        <h1 ref={heading} tabIndex={-1}>Sewa Anda terkonfirmasi</h1>
        <p>Nomor pesanan <strong className="count">{payment.number}</strong>. Simpan nomor ini.</p>
        <p>{handover}{form.method === 'delivery' ? ` ke ${form.address}` : ` di ${SHOP.address}`}. Bawa nomor pesanan dan kartu identitas.</p>
        {summary}
        <p className="panel-actions">
          <Link className="button" href={`/cek-pesanan?kode=${payment.number}`}>Lihat status pesanan</Link>
          <a className="button quiet" href={whatsappUrl(`Halo LuxSuits, saya ingin bertanya tentang pesanan ${payment.number}.`)}>Hubungi lewat WhatsApp</a>
        </p>
        <p><Link href="/">Kembali ke beranda</Link></p>
      </div>
    );
  }

  return (
    <>
      <ol className="progress" aria-label="Langkah sewa">
        {STEPS.map((label, i) => <li key={label} aria-current={i === step ? 'step' : undefined} data-done={i < step || undefined}>{label}</li>)}
      </ol>
      <div className="checkout">
        <div>
          <h1 ref={heading} tabIndex={-1}>{STEPS[step]}</h1>
          {step < 3 && (
            <form ref={formElement} onSubmit={submit} noValidate>
              {step === 0 && (
                <>
                  <Field label="Nama lengkap" autoComplete="name" {...text('name')} />
                  <Field label="Nomor WhatsApp" type="tel" autoComplete="tel" {...text('phone')} />
                  <Field label="Email" type="email" autoComplete="email" {...text('email')} />
                </>
              )}
              {step === 1 && (
                <>
                  <fieldset className="choices">
                    <legend>Cara menerima setelan</legend>
                    <label><input type="radio" name="method" checked={form.method === 'pickup'} onChange={() => set('method', 'pickup')} /> <span>Ambil sendiri, gratis<br /><small>{SHOP.address}</small></span></label>
                    <label><input type="radio" name="method" checked={form.method === 'delivery'} onChange={() => set('method', 'delivery')} /> <span>Diantar, {formatPrice(SHOP.deliveryFee)}<br /><small>Hanya {SHOP.city}</small></span></label>
                  </fieldset>
                  {form.method === 'delivery' && (
                    <>
                      <label>
                        Kota
                        <select value={form.area} onChange={(e) => set('area', e.target.value)} aria-invalid={errors.area ? true : undefined} aria-describedby={errors.area ? 'area-error' : undefined}>
                          <option value="in">{SHOP.city}</option>
                          <option value="out">Di luar {SHOP.city}</option>
                        </select>
                        {errors.area && <span id="area-error" className="error">{errors.area}</span>}
                      </label>
                      <label>
                        Alamat lengkap
                        <textarea rows={3} autoComplete="street-address" value={form.address} onChange={(e) => set('address', e.target.value)} aria-invalid={errors.address ? true : undefined} aria-describedby={errors.address ? 'address-error' : undefined} />
                        {errors.address && <span id="address-error" className="error">{errors.address}</span>}
                      </label>
                      <label className="check"><input type="checkbox" checked={form.collection} onChange={(e) => set('collection', e.target.checked)} /> Jemput kembali di alamat ini, {formatPrice(SHOP.collectionFee)}</label>
                    </>
                  )}
                </>
              )}
              {step === 2 && (
                <>
                  <dl>
                    <dt>Nama</dt><dd>{form.name}</dd>
                    <dt>WhatsApp</dt><dd>{form.phone}</dd>
                    <dt>Email</dt><dd>{form.email}</dd>
                    <dt>Penerimaan</dt><dd>{form.method === 'delivery' ? form.address : `Ambil di ${SHOP.address}`}</dd>
                  </dl>
                  <label className="check">
                    <input type="checkbox" checked={agreed} onChange={(e) => setAgreed(e.target.checked)} aria-invalid={errors.agreed ? true : undefined} aria-describedby={errors.agreed ? 'agreed-error' : undefined} />
                    <span>Saya menyetujui <a href="/syarat" target="_blank">syarat sewa</a></span>
                  </label>
                  {errors.agreed && <p id="agreed-error" className="error">{errors.agreed}</p>}
                </>
              )}
              <div className="panel-actions">
                {step > 0
                  ? <button type="button" className="button quiet" onClick={() => go(step - 1)}>Kembali</button>
                  : <Link className="button quiet" href={`/suits/${suit.slug}${toQuery({ date })}`}>Kembali</Link>}
                <button type="submit" className="button">{step === 2 ? 'Lanjut ke pembayaran' : 'Lanjut'}</button>
              </div>
            </form>
          )}

          {step === 3 && payment.status === 'expired' && (
            <>
              <p role="alert" className="error">Waktu pembayaran habis, jadi setelan dilepas. Data Anda masih tersimpan.</p>
              <button type="button" className="button" onClick={() => { setPayment({ status: 'idle' }); go(2); }}>Coba lagi</button>
            </>
          )}
          {step === 3 && payment.status !== 'expired' && (
            <>
              <p>Setelan ditahan untuk Anda: <Countdown endsAt={payment.endsAt} onEnd={() => setPayment((p) => (['paid', 'processing'].includes(p.status) ? p : { ...p, status: 'expired' }))} /></p>
              {payment.status === 'failed' && <p role="alert" className="error">Pembayaran gagal. Tidak ada biaya yang ditarik, silakan coba lagi.</p>}
              {payment.status === 'pending' && <p role="status">Menunggu pembayaran. Selesaikan di aplikasi pembayaran Anda sebelum waktu habis.</p>}
              <fieldset className="simulation" disabled={payment.status === 'processing'}>
                <legend>Simulasi pembayaran</legend>
                <button type="button" className="button" onClick={() => simulate('paid')}>{payment.status === 'processing' ? 'Memproses…' : `Bayar ${formatPrice(total)}`}</button>
                <button type="button" className="button quiet" onClick={() => simulate('pending')}>Simulasikan tertunda</button>
                <button type="button" className="button quiet" onClick={() => simulate('failed')}>Simulasikan gagal</button>
              </fieldset>
            </>
          )}
        </div>
        {summary}
      </div>
    </>
  );
}
