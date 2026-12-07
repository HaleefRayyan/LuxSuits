'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useRef, useTransition } from 'react';
import { formatDate, parseEventDate } from '../lib/dates.js';
import { COLORS, JACKET_SIZES, OCCASIONS, toQuery } from '../lib/options.js';

function Fields({ values, min, max, error, idPrefix }) {
  return (
    <>
      <label>
        Tanggal acara
        <input type="date" name="date" defaultValue={values.date} min={min} max={max} aria-invalid={error ? true : undefined} aria-describedby={error ? `${idPrefix}-error` : undefined} />
        {error && <span id={`${idPrefix}-error`} role="alert" className="error">{error}</span>}
      </label>
      <label>
        Ukuran jas
        <select name="size" defaultValue={values.size ?? ''}>
          <option value="">Semua ukuran</option>
          {JACKET_SIZES.map((s) => <option key={s}>{s}</option>)}
        </select>
      </label>
      <label>
        Acara
        <select name="occasion" defaultValue={values.occasion ?? ''}>
          <option value="">Semua acara</option>
          {Object.entries(OCCASIONS).map(([key, label]) => <option key={key} value={key}>{label}</option>)}
        </select>
      </label>
      <label>
        Warna
        <select name="color" defaultValue={values.color ?? ''}>
          <option value="">Semua warna</option>
          {COLORS.map((c) => <option key={c}>{c}</option>)}
        </select>
      </label>
    </>
  );
}

export function CatalogControls({ values, view, min, max, error, children }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const dialog = useRef(null);
  const date = parseEventDate(values.date, min).date;

  const go = (next) => startTransition(() => router.push(`/suits${toQuery(next)}`, { scroll: false }));
  function submit(event) {
    event.preventDefault();
    dialog.current?.close();
    go({ ...Object.fromEntries(new FormData(event.currentTarget)), view: values.view });
  }

  const chips = [
    date && ['date', formatDate(date)],
    values.size && ['size', `Ukuran ${values.size}`],
    values.occasion && ['occasion', OCCASIONS[values.occasion]],
    values.color && ['color', values.color],
  ].filter(Boolean);
  const key = JSON.stringify(values);

  return (
    <>
      <form action="/suits" className="filters wide-only" onSubmit={submit} key={`a${key}`}>
        <Fields values={values} min={min} max={max} error={error} idPrefix="wide" />
        {values.view && <input type="hidden" name="view" value={values.view} />}
        <button type="submit" className="button">Terapkan</button>
      </form>

      <div className="narrow-only">
        <button type="button" className="button quiet" onClick={() => dialog.current.showModal()}>
          Filter{chips.length > 0 && ` (${chips.length})`}
        </button>
        {error && <p role="alert" className="error">{error}</p>}
      </div>
      <dialog ref={dialog} className="panel" aria-label="Filter" onClick={(e) => e.target === dialog.current && dialog.current.close()}>
        <form className="panel-body" onSubmit={submit} key={`b${key}`}>
          <h2>Filter</h2>
          <Fields values={values} min={min} max={max} error={error} idPrefix="narrow" />
          <div className="panel-actions">
            <button type="button" className="button quiet" onClick={() => dialog.current.close()}>Batal</button>
            <button type="submit" className="button">Terapkan</button>
          </div>
        </form>
      </dialog>

      <div className="results-bar">
        <p role="status">{pending ? 'Mencari setelan…' : ''}</p>
        {chips.length > 0 && (
          <ul className="chips" aria-label="Filter aktif">
            {chips.map(([name, label]) => (
              <li key={name}>
                <button type="button" aria-label={`Hapus filter ${label}`} onClick={() => go({ ...values, [name]: undefined })}>
                  {label}
                  <svg viewBox="0 0 12 12" width="10" height="10" stroke="currentColor" strokeWidth="1.5" aria-hidden="true"><path d="m1 1 10 10M11 1 1 11" /></svg>
                </button>
              </li>
            ))}
            <li><Link href={`/suits${toQuery({ view: values.view })}`} scroll={false}>Hapus semua</Link></li>
          </ul>
        )}
        <div className="views" role="group" aria-label="Tampilan">
          <button type="button" aria-pressed={view === 'rak'} onClick={() => go({ ...values, view: 'rak' })}>Rak</button>
          <button type="button" aria-pressed={view === 'semua'} onClick={() => go({ ...values, view: 'semua' })}>Lihat semua</button>
        </div>
      </div>
      <div className="results" aria-busy={pending}>{children}</div>
    </>
  );
}
