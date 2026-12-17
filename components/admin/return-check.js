'use client';

import Link from 'next/link';
import { useState } from 'react';
import { KIND, PAYMENT_TYPE } from '../../lib/admin-labels.js';
import { formatPrice } from '../../lib/options.js';

const VERDICTS = [
  ['ok', 'Baik'],
  ['clean', 'Perlu cuci khusus'],
  ['damaged', 'Rusak'],
  ['missing', 'Hilang'],
];

const toAmount = (value) => Math.max(0, Math.round(Number(value) || 0));

// Inspects each garment and works out the deposit refund. Frontend only:
// finishing changes this page until it is reloaded.
export function ReturnCheck({ booking, lateDays }) {
  const [checks, setChecks] = useState(() =>
    Object.fromEntries(booking.items.map((g) => [g.id, { verdict: 'ok', amount: '', note: '', repair: true }])));
  const [lateFee, setLateFee] = useState('');
  const [finished, setFinished] = useState(false);

  const update = (id, changes) => setChecks((c) => ({ ...c, [id]: { ...c[id], ...changes } }));
  const lines = booking.items
    .filter((g) => checks[g.id].verdict !== 'ok')
    .map((g) => [`${KIND[g.kind]} ${g.size}: ${VERDICTS.find(([v]) => v === checks[g.id].verdict)[1].toLowerCase()}`, toAmount(checks[g.id].amount)]);
  if (lateDays > 0) lines.push([`Terlambat ${lateDays} hari`, toAmount(lateFee)]);
  const deductions = lines.reduce((sum, [, amount]) => sum + amount, 0);
  const refund = Math.max(0, booking.deposit_total - deductions);
  const owed = Math.max(0, deductions - booking.deposit_total);
  const method = PAYMENT_TYPE[booking.payments.at(-1)?.payment_type] ?? 'metode pembayaran awal';
  const toRepair = booking.items.filter((g) => checks[g.id].verdict === 'damaged' && checks[g.id].repair);

  if (finished) {
    return (
      <div className="block" role="status">
        <h2>Pengembalian selesai</h2>
        <p>{refund ? `Deposit ${formatPrice(refund)} dikembalikan ke ${method} pelanggan.` : 'Tidak ada deposit yang dikembalikan.'}
          {owed > 0 && ` Tagih ${formatPrice(owed)} ke pelanggan.`}</p>
        {toRepair.length > 0 && <p>Masuk perbaikan: {toRepair.map((g) => g.code).join(', ')}.</p>}
        <div className="admin-head-actions">
          <Link className="button" href="/admin/pengembalian">Kembali ke daftar</Link>
          <Link className="button quiet" href={`/admin/pesanan/${booking.id}`}>Buka pesanan</Link>
        </div>
      </div>
    );
  }

  return (
    <form className="detail-grid" onSubmit={(e) => { e.preventDefault(); setFinished(true); window.scrollTo({ top: 0 }); }}>
      <section aria-labelledby="inspect-title">
        <h2 id="inspect-title" className="inspect-title">Periksa setiap barang</h2>
        <ol className="inspect">
          {booking.items.map((g) => {
            const check = checks[g.id];
            const name = `verdict-${g.id}`;
            return (
              <li key={g.id}>
                <div>
                  <h3>{KIND[g.kind]} {g.size}</h3>
                  <p>{g.code}</p>
                </div>
                <div>
                  <fieldset>
                    <legend className="sr">Kondisi {KIND[g.kind]} {g.size}</legend>
                    <div className="verdicts">
                      {VERDICTS.map(([value, label]) => (
                        <label key={value}>
                          <input type="radio" name={name} value={value} checked={check.verdict === value} onChange={() => update(g.id, { verdict: value })} />
                          <span>{label}</span>
                        </label>
                      ))}
                    </div>
                  </fieldset>
                  {check.verdict !== 'ok' && (
                    <div className="inspect-extra">
                      <label>
                        Potongan (Rp)
                        <input type="number" min="0" step="5000" inputMode="numeric" value={check.amount} onChange={(e) => update(g.id, { amount: e.target.value })} placeholder="0" />
                      </label>
                      <label>
                        Catatan
                        <input value={check.note} onChange={(e) => update(g.id, { note: e.target.value })} placeholder={check.verdict === 'damaged' ? 'Misalnya jahitan lengan kiri lepas' : 'Misalnya noda di kerah'} />
                      </label>
                      {check.verdict === 'damaged' && (
                        <label className="check">
                          <input type="checkbox" checked={check.repair} onChange={(e) => update(g.id, { repair: e.target.checked })} />
                          Kirim ke perbaikan, jangan disewakan dulu
                        </label>
                      )}
                    </div>
                  )}
                </div>
              </li>
            );
          })}
          {lateDays > 0 && (
            <li>
              <div>
                <h3 className="error">Terlambat {lateDays} hari</h3>
                <p>Isi potongan bila keterlambatan dikenakan biaya.</p>
              </div>
              <label>
                Potongan keterlambatan (Rp)
                <input type="number" min="0" step="5000" inputMode="numeric" value={lateFee} onChange={(e) => setLateFee(e.target.value)} placeholder="0" />
              </label>
            </li>
          )}
        </ol>
      </section>

      <aside className="refund" aria-labelledby="refund-title">
        <h2 id="refund-title">Deposit</h2>
        <table className="money">
          <tbody>
            <tr><th scope="row">Deposit dibayar</th><td>{formatPrice(booking.deposit_total)}</td></tr>
            {lines.map(([label, amount]) => (
              <tr key={label}><th scope="row">{label}</th><td>−{formatPrice(amount)}</td></tr>
            ))}
            <tr className="total"><th scope="row">Dikembalikan</th><td aria-live="polite">{formatPrice(refund)}</td></tr>
          </tbody>
        </table>
        {owed > 0 && <p>Potongan melebihi deposit. Tagih {formatPrice(owed)} ke pelanggan.</p>}
        <p>Dikembalikan otomatis ke {method} lewat Midtrans.</p>
        <button type="submit" className="button light">Selesaikan pengembalian</button>
      </aside>
    </form>
  );
}
