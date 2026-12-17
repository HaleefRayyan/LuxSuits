'use client';

import { useState } from 'react';

// A one-step task such as "Tandai diambil". Frontend only: the change lives
// in this page until it is reloaded.
export function QuickAction({ label, done, quiet = false }) {
  const [isDone, setDone] = useState(false);
  return (
    <div aria-live="polite">
      {isDone ? (
        <span className="done-note">
          ✓ {done}
          <button type="button" onClick={() => setDone(false)}>Urungkan</button>
        </span>
      ) : (
        <button type="button" className={quiet ? 'button quiet' : 'button'} onClick={() => setDone(true)}>{label}</button>
      )}
    </div>
  );
}
