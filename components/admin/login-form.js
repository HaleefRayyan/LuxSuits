'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';

// Design only: any email and password opens the admin. Real sign-in comes
// with the backend.
export function LoginForm() {
  const router = useRouter();
  const [show, setShow] = useState(false);
  const [busy, setBusy] = useState(false);
  return (
    <form onSubmit={(e) => { e.preventDefault(); setBusy(true); router.push('/admin'); }}>
      <h1>Masuk admin</h1>
      <p>Untuk staf LuxSuits.</p>
      <label>
        Email
        <input type="email" name="email" autoComplete="username" required />
      </label>
      <label>
        Kata sandi
        <input type={show ? 'text' : 'password'} name="password" autoComplete="current-password" required />
      </label>
      <label className="check">
        <input type="checkbox" checked={show} onChange={(e) => setShow(e.target.checked)} />
        Tampilkan kata sandi
      </label>
      <button type="submit" className="button" disabled={busy}>{busy ? 'Membuka…' : 'Masuk'}</button>
    </form>
  );
}
