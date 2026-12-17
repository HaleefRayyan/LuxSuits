import Link from 'next/link';
import { CsvButton } from '../../../../components/admin/csv-button.js';
import { OwnerOnly } from '../../../../components/admin/owner-only.js';
import { depositsHeld, listPayments, listRefunds } from '../../../../lib/admin.js';
import { bookingCode, bookingFees, formatTime, PAYMENT, PAYMENT_TYPE } from '../../../../lib/admin-labels.js';
import { addDays, formatDate, formatShortDate, today } from '../../../../lib/dates.js';
import { formatPrice } from '../../../../lib/options.js';
import { getRole } from '../../../../lib/role.js';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Laporan' };

const DATE = /^\d{4}-\d{2}-\d{2}$/;
const monthStart = (date) => `${date.slice(0, 7)}-01`;
const monthEnd = (date) => addDays(monthStart(addDays(monthStart(date), 32)), -1);
// Monday of the week containing date.
const weekOf = (date) => addDays(date, -((new Date(`${date}T00:00:00Z`).getUTCDay() + 6) % 7));
const jakartaDay = (iso) => new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Jakarta' }).format(new Date(iso));
const REFUND_KIND = { deposit: 'Deposit', cancellation: 'Pembatalan' };
const REFUND_STATUS = { processing: 'Diproses', done: 'Selesai', failed: 'Gagal' };

function period(params, now) {
  const lastMonth = addDays(monthStart(now), -1);
  if (params.periode === 'bulan-lalu') return { key: 'bulan-lalu', from: monthStart(lastMonth), to: monthEnd(lastMonth) };
  if (params.periode === 'pilih' && DATE.test(params.dari ?? '') && DATE.test(params.sampai ?? '') && params.dari <= params.sampai) {
    return { key: 'pilih', from: params.dari, to: params.sampai };
  }
  return { key: 'bulan-ini', from: monthStart(now), to: now };
}

export default async function ReportsPage({ searchParams }) {
  if (await getRole() !== 'owner') return <OwnerOnly title="Laporan" />;
  const now = today();
  const { key, from, to } = period(await searchParams, now);
  const [payments, refunds, held] = await Promise.all([listPayments({ from, to }), listRefunds({ from, to }), depositsHeld()]);

  const income = payments.filter((p) => p.status === 'paid' && p.booking_status !== 'cancelled')
    .map((p) => ({ ...p, income: p.rental_total + bookingFees(p), day: jakartaDay(p.paid_at) }));
  const total = income.reduce((sum, p) => sum + p.income, 0);
  const refunded = refunds.reduce((sum, r) => sum + r.amount, 0);

  const weeks = new Map();
  for (let w = weekOf(from); w <= to; w = addDays(w, 7)) weeks.set(w, 0);
  for (const p of income) weeks.set(weekOf(p.day), (weeks.get(weekOf(p.day)) ?? 0) + p.income);
  const peak = Math.max(1, ...weeks.values());

  const suits = new Map();
  for (const p of income) {
    const s = suits.get(p.slug) ?? { name: p.suit, slug: p.slug, rentals: 0, income: 0 };
    s.rentals += 1; s.income += p.income; suits.set(p.slug, s);
  }
  const bySuit = [...suits.values()].sort((a, b) => b.income - a.income);

  const tabs = [['bulan-ini', 'Bulan ini'], ['bulan-lalu', 'Bulan lalu']];
  return (
    <>
      <header className="admin-head">
        <div>
          <h1>Laporan</h1>
          <p>{formatDate(from)} sampai {formatDate(to)}. Pendapatan dihitung menurut tanggal pembayaran.</p>
        </div>
      </header>

      <div className="toolbar">
        <ul className="status-tabs" aria-label="Periode">
          {tabs.map(([k, label]) => (
            <li key={k}><Link href={`/admin/laporan?periode=${k}`} aria-current={k === key ? 'page' : undefined}>{label}</Link></li>
          ))}
        </ul>
        <form className="range" action="/admin/laporan">
          <input type="hidden" name="periode" value="pilih" />
          <label>Dari<input type="date" name="dari" defaultValue={from} required /></label>
          <label>Sampai<input type="date" name="sampai" defaultValue={to} required /></label>
          <button type="submit" className={key === 'pilih' ? 'button' : 'button quiet'}>Tampilkan</button>
        </form>
      </div>

      <ul className="tally report-tally" aria-label="Ringkasan periode">
        <li><div><strong>{formatPrice(total)}</strong><span>Pendapatan sewa dan ongkir</span></div></li>
        <li><div><strong>{income.length}</strong><span>Sewa dibayar</span></div></li>
        <li><div><strong>{formatPrice(held.amount)}</strong><span>Deposit ditahan sekarang ({held.bookings} pesanan)</span></div></li>
        <li><div><strong>{formatPrice(refunded)}</strong><span>Dana dikembalikan</span></div></li>
      </ul>

      <div className="report-grid">
        <section className="block" aria-labelledby="week-title">
          <h2 id="week-title">Pendapatan per minggu</h2>
          <table className="bars">
            <caption className="sr">Pendapatan per minggu, mulai hari Senin</caption>
            <tbody>
              {[...weeks].map(([week, amount]) => (
                <tr key={week}>
                  <th scope="row">{formatShortDate(week)}</th>
                  <td>
                    <span className="bar" style={{ '--share': amount / peak }} aria-hidden="true" />
                    <span className="bar-value">{formatPrice(amount)}</span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>
        <section className="block" aria-labelledby="suit-title">
          <h2 id="suit-title">Per setelan</h2>
          {bySuit.length ? (
            <table className="table">
              <thead><tr><th scope="col">Setelan</th><th scope="col" className="num">Sewa</th><th scope="col" className="num">Hari keluar</th><th scope="col" className="num">Pendapatan</th></tr></thead>
              <tbody>
                {bySuit.map((s) => (
                  <tr key={s.slug}><td><Link href={`/admin/setelan/${s.slug}`}>{s.name}</Link></td><td className="num">{s.rentals}</td><td className="num">{s.rentals * 3}</td><td className="num">{formatPrice(s.income)}</td></tr>
                ))}
              </tbody>
            </table>
          ) : <p className="task-empty">Belum ada sewa dibayar di periode ini.</p>}
        </section>
      </div>

      <section className="admin-section" aria-labelledby="pay-title">
        <div className="section-head">
          <h2 id="pay-title">Pembayaran</h2>
          <CsvButton filename={`luxsuits-pembayaran-${from}-${to}.csv`}
            header={['Tanggal', 'Kode', 'Pelanggan', 'Setelan', 'Metode', 'Status', 'Jumlah']}
            rows={payments.map((p) => [jakartaDay(p.paid_at), bookingCode(p.booking_id), p.name, p.suit, PAYMENT_TYPE[p.payment_type] ?? '', PAYMENT[p.status], p.amount])} />
        </div>
        {payments.length ? (
          <div className="table-wrap">
            <table className="table stack">
              <thead><tr><th scope="col">Pelanggan</th><th scope="col" className="hide-narrow">Waktu</th><th scope="col" className="hide-narrow">Metode</th><th scope="col">Status</th><th scope="col" className="num">Jumlah</th></tr></thead>
              <tbody>
                {payments.map((p) => (
                  <tr key={p.id}>
                    <td><Link className="row-link" href={`/admin/pesanan/${p.booking_id}`}>{p.name}</Link><small className="code">{bookingCode(p.booking_id)}</small></td>
                    <td className="hide-narrow">{formatTime(p.paid_at)}</td>
                    <td className="hide-narrow">{PAYMENT_TYPE[p.payment_type] ?? '–'}</td>
                    <td className="cell-side">{PAYMENT[p.status]}{p.needs_review && <small className="error">Perlu dicek</small>}</td>
                    <td className="num cell-date">{formatPrice(p.amount)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : <p className="task-empty">Tidak ada pembayaran di periode ini.</p>}
      </section>

      <section className="admin-section" aria-labelledby="refund-title">
        <div className="section-head">
          <h2 id="refund-title">Pengembalian dana</h2>
          <CsvButton filename={`luxsuits-pengembalian-dana-${from}-${to}.csv`}
            header={['Tanggal', 'Kode', 'Pelanggan', 'Jenis', 'Alasan', 'Status', 'Jumlah']}
            rows={refunds.map((r) => [jakartaDay(r.created_at), bookingCode(r.booking_id), r.name, REFUND_KIND[r.kind], r.reason, REFUND_STATUS[r.status], r.amount])} />
        </div>
        {refunds.length ? (
          <div className="table-wrap">
            <table className="table stack">
              <thead><tr><th scope="col">Pelanggan</th><th scope="col" className="hide-narrow">Tanggal</th><th scope="col">Jenis</th><th scope="col" className="hide-narrow">Status</th><th scope="col" className="num">Jumlah</th></tr></thead>
              <tbody>
                {refunds.map((r) => (
                  <tr key={r.id}>
                    <td><Link className="row-link" href={`/admin/pesanan/${r.booking_id}`}>{r.name}</Link><small className="code">{bookingCode(r.booking_id)}</small></td>
                    <td className="hide-narrow">{formatShortDate(jakartaDay(r.created_at))}</td>
                    <td className="cell-side">{REFUND_KIND[r.kind]}{r.reason && <small>{r.reason}</small>}</td>
                    <td className="hide-narrow">{REFUND_STATUS[r.status]}{r.payment_type && <small>ke {PAYMENT_TYPE[r.payment_type]}</small>}</td>
                    <td className="num cell-date">{formatPrice(r.amount)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : <p className="task-empty">Tidak ada pengembalian dana di periode ini.</p>}
      </section>
    </>
  );
}
