'use client';

import { useId, useRef, useState } from 'react';
import { formatDate, parseEventDate } from '../lib/dates.js';

// A button that opens a focused panel for the event date. Submits to the same
// page with ?date=.
export function DateDialog({ action, date, min, max, label = 'Pilih tanggal', className = 'button' }) {
  const dialog = useRef(null);
  const title = useId();
  const [value, setValue] = useState(date ?? '');
  const parsed = parseEventDate(value, min);
  return (
    <>
      <button type="button" className={className} onClick={() => dialog.current.showModal()}>{label}</button>
      <dialog ref={dialog} className="panel" aria-labelledby={title} onClick={(e) => e.target === dialog.current && dialog.current.close()}>
        <form action={action} className="panel-body" onSubmit={() => dialog.current.close()}>
          <h2 id={title}>Kapan acara Anda?</h2>
          <label>
            Tanggal acara
            <input type="date" name="date" required min={min} max={max} value={value} onChange={(e) => setValue(e.target.value)} />
          </label>
          <p className="hint" aria-live="polite">
            {parsed.date ? formatDate(parsed.date) : parsed.error ?? 'Kami tampilkan hanya setelan yang bisa disewa hari itu.'}
          </p>
          <div className="panel-actions">
            <button type="button" className="button quiet" onClick={() => dialog.current.close()}>Batal</button>
            <button type="submit" className="button">Tampilkan setelan</button>
          </div>
        </form>
      </dialog>
    </>
  );
}
