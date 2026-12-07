'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useRef, useState, useTransition } from 'react';
import { addDays, formatDate, parseEventDate } from '../lib/dates.js';
import { formatPrice, toQuery, whatsappUrl } from '../lib/options.js';
import { suggestSize } from '../lib/sizing.js';

const KINDS = { jacket: 'Ukuran jas', trousers: 'Ukuran celana' };

function SizeHelp({ onUse, sizes }) {
  const [result, setResult] = useState();
  function submit(event) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    setResult(suggestSize({
      height: Number(data.get('height')), weight: Number(data.get('weight')), waist: Number(data.get('waist')),
    }));
  }
  const isFree = (kind, size) => sizes.some((s) => s.kind === kind && s.size === size && s.free);
  return (
    <details className="size-help">
      <summary>Bantu pilih ukuran</summary>
      <form onSubmit={submit}>
        <label>Tinggi (cm)<input name="height" type="number" inputMode="numeric" min="100" max="230" required /></label>
        <label>Berat (kg)<input name="weight" type="number" inputMode="numeric" min="30" max="200" required /></label>
        <label>Ukuran celana biasa (opsional)<input name="waist" type="number" inputMode="numeric" min="24" max="50" /></label>
        <button type="submit" className="button quiet">Sarankan ukuran</button>
      </form>
      <div aria-live="polite">
        {result && (
          <>
            <p>Perkiraan: jas {result.jacket}{result.trousers && `, celana ${result.trousers}`}. Kecocokannya diperiksa saat pengambilan.</p>
            {!isFree('jacket', result.jacket) && <p className="error">Jas {result.jacket} tidak tersedia pada tanggal ini.</p>}
            <button type="button" className="button quiet" onClick={() => onUse(result)}>Pakai saran ini</button>
          </>
        )}
        {result === null && (
          <p>Ukuran Anda di luar rentang saran kami. <a href={whatsappUrl('Halo LuxSuits, saya butuh bantuan memilih ukuran.')}>Tanya lewat WhatsApp</a>.</p>
        )}
      </div>
    </details>
  );
}

// Date, then sizes, then rent. filters are the catalog filters to keep.
export function SuitBooking({ suit, sizes, date, dateError, rawDate, preferredSize, filters, min, max }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [chosen, setChosen] = useState({ jacket: preferredSize });
  const dateInput = useRef(null);
  const sizeArea = useRef(null);

  const free = (kind) => sizes.filter((s) => s.kind === kind && s.free).map((s) => s.size);
  // Ignores a size that is no longer free.
  const picked = (kind) => (date && free(kind).includes(chosen[kind]) ? chosen[kind] : undefined);
  const soldOut = Boolean(date) && Object.keys(KINDS).some((kind) => free(kind).length === 0);

  function changeDate(value) {
    if (value && !/^\d{4}-/.test(value)) return;
    startTransition(() => router.replace(`/suits/${suit.slug}${toQuery({ ...filters, date: value })}`, { scroll: false }));
  }

  function focusSizes() {
    const kind = picked('jacket') ? 'trousers' : 'jacket';
    const input = sizeArea.current.querySelector(`input[name="${kind}"]:not(:disabled)`);
    input?.focus();
    input?.scrollIntoView({ block: 'center' });
  }

  const ready = picked('jacket') && picked('trousers');
  let action;
  if (!date) {
    action = (
      <button type="button" className="button" onClick={() => { dateInput.current.scrollIntoView({ block: 'center' }); dateInput.current.focus(); try { dateInput.current.showPicker(); } catch { /* focus is enough */ } }}>
        Pilih tanggal acara
      </button>
    );
  } else if (soldOut) {
    action = <Link className="button" href={`/suits${toQuery({ ...filters, date })}`}>Lihat setelan lain</Link>;
  } else if (!ready) {
    action = <button type="button" className="button" onClick={focusSizes}>Pilih ukuran</button>;
  } else {
    action = (
      <Link className="button" href={`/sewa${toQuery({ suit: suit.slug, date, jacket: chosen.jacket, trousers: chosen.trousers })}`}>
        Sewa setelan ini, {formatPrice(suit.rental_price)}
      </Link>
    );
  }

  const parsed = parseEventDate(rawDate, min);
  return (
    <div className="suit-booking" aria-busy={pending}>
      <label>
        Tanggal acara
        <input
          key={rawDate}
          ref={dateInput}
          type="date"
          defaultValue={rawDate}
          min={min}
          max={max}
          aria-invalid={dateError ? true : undefined}
          aria-describedby="date-note"
          onChange={(e) => { if (!e.target.value || e.target.value >= '2000') changeDate(e.target.value); }}
        />
      </label>
      <div id="date-note" aria-live="polite">
        {pending && <p className="muted">Memeriksa ketersediaan…</p>}
        {!pending && dateError && <p className="error">{dateError}</p>}
        {!pending && parsed.date && (
          <p>Acara {formatDate(parsed.date)}.<br />Ambil {formatDate(addDays(parsed.date, -1))}, kembalikan {formatDate(addDays(parsed.date, 1))}.</p>
        )}
        {!pending && !rawDate && <p className="muted">Pilih tanggal dulu untuk melihat ukuran yang tersedia.</p>}
        {!pending && soldOut && <p className="error">Setelan ini sudah penuh pada tanggal itu.</p>}
      </div>

      <div ref={sizeArea}>
        {Object.entries(KINDS).map(([kind, label]) => (
          <fieldset key={kind} className="sizes" disabled={!date}>
            <legend>{label}</legend>
            {sizes.filter((s) => s.kind === kind).map((s) => (
              <label key={s.size} className={date && !s.free ? 'taken' : undefined}>
                <input
                  type="radio"
                  name={kind}
                  value={s.size}
                  disabled={!s.free}
                  checked={picked(kind) === s.size}
                  onChange={() => setChosen((c) => ({ ...c, [kind]: s.size }))}
                />
                <span>{s.size}{date && !s.free && <span className="sr"> tidak tersedia</span>}</span>
              </label>
            ))}
          </fieldset>
        ))}
      </div>
      <SizeHelp sizes={sizes} onUse={(r) => setChosen((c) => ({ jacket: r.jacket, trousers: r.trousers ?? c.trousers }))} />
      <div className="suit-action">
        <p className="suit-action-price"><strong>{formatPrice(suit.rental_price)}</strong> <span className="muted">+ deposit {formatPrice(suit.deposit)}</span></p>
        {action}
      </div>
    </div>
  );
}
