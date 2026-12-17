'use client';

import { useState } from 'react';

// Frontend only: the note is kept on this page until it is reloaded.
export function CustomerNote() {
  const [note, setNote] = useState('');
  const [saved, setSaved] = useState('');
  return (
    <form className="actions" onSubmit={(e) => { e.preventDefault(); setSaved(note); }}>
      <label>
        <span className="sr">Catatan staf</span>
        <textarea value={note} onChange={(e) => setNote(e.target.value)} placeholder="Misalnya suka potongan slim, lengan jas perlu dipendekkan" />
      </label>
      <button type="submit" className="button quiet" disabled={note === saved}>Simpan catatan</button>
      <p className="status-message" data-tone={saved && note === saved ? 'done' : undefined} aria-live="polite">{saved && note === saved ? 'Catatan disimpan.' : ''}</p>
    </form>
  );
}
