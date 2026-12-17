'use client';

import { useState } from 'react';
import { formatTime } from '../../lib/admin-labels.js';
import { ROLES } from '../../lib/staff.js';

const STATUS = { active: 'Aktif', invited: 'Undangan terkirim', inactive: 'Nonaktif' };

// Invite, change roles, deactivate. Frontend only: changes stay on this page.
export function StaffManager({ initial }) {
  const [staff, setStaff] = useState(initial);
  const [invite, setInvite] = useState({ name: '', email: '', role: 'staff' });
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const owners = staff.filter((s) => s.role === 'owner' && s.status !== 'inactive').length;

  const update = (id, changes, note) => {
    setStaff((list) => list.map((s) => (s.id === id ? { ...s, ...changes } : s)));
    setMessage(note);
  };

  function send(e) {
    e.preventDefault();
    const email = invite.email.trim().toLowerCase();
    if (!invite.name.trim() || !/^\S+@\S+\.\S+$/.test(email)) return setError('Isi nama dan email yang benar.');
    if (staff.some((s) => s.email === email)) return setError('Email ini sudah terdaftar.');
    setStaff((list) => [...list, { id: Date.now(), ...invite, email, status: 'invited', lastActive: null }]);
    setInvite({ name: '', email: '', role: 'staff' });
    setError('');
    setMessage(`Undangan dikirim ke ${email}.`);
  }

  return (
    <div className="detail-grid">
      <section className="block" aria-labelledby="team-title">
        <h2 id="team-title">Tim</h2>
        <p className="status-message" data-tone={message ? 'done' : undefined} aria-live="polite">{message}</p>
        <div className="table-wrap">
          <table className="table">
            <thead><tr><th scope="col">Nama</th><th scope="col">Peran</th><th scope="col" className="hide-narrow">Status</th><th scope="col"><span className="sr">Tindakan</span></th></tr></thead>
            <tbody>
              {staff.map((s) => {
                const lastOwner = s.role === 'owner' && s.status !== 'inactive' && owners === 1;
                return (
                  <tr key={s.id} className={s.status === 'inactive' ? 'inactive' : undefined}>
                    <td><strong>{s.name}</strong><small>{s.email}</small></td>
                    <td>
                      <select aria-label={`Peran ${s.name}`} value={s.role} disabled={lastOwner || s.status === 'inactive'}
                        onChange={(e) => update(s.id, { role: e.target.value }, `${s.name} sekarang ${ROLES[e.target.value]}.`)}>
                        {Object.entries(ROLES).map(([k, label]) => <option key={k} value={k}>{label}</option>)}
                      </select>
                      {lastOwner && <small>Pemilik terakhir</small>}
                    </td>
                    <td className="hide-narrow">{STATUS[s.status]}{s.lastActive && s.status === 'active' && <small>Terakhir {formatTime(s.lastActive)}</small>}</td>
                    <td className="num">
                      {s.status === 'inactive'
                        ? <button type="button" className="link-button" onClick={() => update(s.id, { status: 'active' }, `${s.name} diaktifkan lagi.`)}>Aktifkan</button>
                        : <button type="button" className="link-button" disabled={lastOwner} onClick={() => update(s.id, { status: 'inactive' }, `${s.name} tidak bisa masuk lagi.`)}>
                            {s.status === 'invited' ? 'Batalkan undangan' : 'Nonaktifkan'}
                          </button>}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>
      <div className="side-stack">
        <section className="block" aria-labelledby="invite-title">
          <h2 id="invite-title">Undang staf</h2>
          <form className="actions" onSubmit={send} noValidate>
            <label>Nama<input value={invite.name} onChange={(e) => setInvite({ ...invite, name: e.target.value })} autoComplete="off" /></label>
            <label>Email<input type="email" value={invite.email} onChange={(e) => setInvite({ ...invite, email: e.target.value })} autoComplete="off" /></label>
            <label>
              Peran
              <select value={invite.role} onChange={(e) => setInvite({ ...invite, role: e.target.value })}>
                {Object.entries(ROLES).map(([k, label]) => <option key={k} value={k}>{label}</option>)}
              </select>
            </label>
            {error && <p className="error" role="alert">{error}</p>}
            <button type="submit" className="button">Kirim undangan</button>
          </form>
        </section>
        <section className="block" aria-labelledby="roles-title">
          <h2 id="roles-title">Hak akses</h2>
          <dl>
            <dt>Pemilik</dt><dd>Semua halaman, termasuk laporan, staf, harga, dan pengembalian dana.</dd>
            <dt>Staf</dt><dd>Pesanan, pengembalian, ketersediaan, pelanggan, dan kondisi barang. Tidak bisa mengubah harga atau membatalkan pesanan yang sudah dibayar.</dd>
          </dl>
        </section>
      </div>
    </div>
  );
}
