import Link from 'next/link';
import { getAvailability, listSuitsAdmin } from '../../../../lib/admin.js';
import { bookingCode, KIND } from '../../../../lib/admin-labels.js';
import { addDays, formatDate, formatShortDate, today } from '../../../../lib/dates.js';
import { toQuery } from '../../../../lib/options.js';

export const dynamic = 'force-dynamic';

export const metadata = { title: 'Ketersediaan' };

const DAYS = 14;
const weekday = (date) => new Intl.DateTimeFormat('id-ID', { weekday: 'short', timeZone: 'UTC' }).format(new Date(`${date}T00:00:00Z`));
const isSunday = (date) => new Date(`${date}T00:00:00Z`).getUTCDay() === 0;
const LABEL = { rent: 'Disewa', held: 'Menunggu bayar', late: 'Terlambat', clean: 'Dicuci dan dirapikan', repair: 'Perbaikan' };

// One state per day for a garment, then merged into spans of equal state.
function rowSpans(garment, blocks, days, now) {
  if (garment.condition === 'repair') return [{ kind: 'repair', length: days.length }];
  const cells = days.map(() => null);
  for (const block of blocks) {
    const late = block.status === 'picked_up' && block.return_date < now;
    const rentedUntil = late ? now : block.return_date;
    const cleanUntil = late ? addDays(now, 2) : block.last;
    days.forEach((day, i) => {
      if (day < block.start || day > cleanUntil) return;
      const kind = day > rentedUntil ? 'clean' : late ? 'late' : block.status === 'held' ? 'held' : 'rent';
      cells[i] = { kind, block };
    });
  }
  const spans = [];
  cells.forEach((cell, i) => {
    const last = spans.at(-1);
    if (last && cell && last.kind === cell.kind && last.block === cell.block) last.length += 1;
    else if (last && !cell && !last.kind) last.length += 1;
    else spans.push({ kind: cell?.kind, block: cell?.block, length: 1, index: i });
  });
  return spans;
}

export default async function AvailabilityPage({ searchParams }) {
  const params = await searchParams;
  const now = today();
  const from = /^\d{4}-\d{2}-\d{2}$/.test(params.from ?? '') && !Number.isNaN(Date.parse(params.from)) ? params.from : addDays(now, -1);
  const suits = await listSuitsAdmin();
  const suit = suits.some((s) => s.slug === params.suit) ? params.suit : null;
  const { garments, blocks } = await getAvailability({ from, days: DAYS, suit });
  const days = Array.from({ length: DAYS }, (_, i) => addDays(from, i));
  const link = (values) => `/admin/ketersediaan${toQuery({ suit, ...values })}`;

  const groups = [];
  for (const g of garments) {
    if (groups.at(-1)?.slug !== g.slug) groups.push({ slug: g.slug, name: g.suit, garments: [] });
    groups.at(-1).garments.push(g);
  }

  return (
    <>
      <header className="admin-head">
        <div>
          <h1>Ketersediaan</h1>
          <p>{formatDate(from)} sampai {formatDate(days.at(-1))}</p>
        </div>
        <div className="week-nav">
          <Link className="button quiet" href={link({ from: addDays(from, -7) })}>← Minggu sebelumnya</Link>
          <Link className="button quiet" href={link({})}>Hari ini</Link>
          <Link className="button quiet" href={link({ from: addDays(from, 7) })}>Minggu berikutnya →</Link>
        </div>
      </header>

      <form className="toolbar" action="/admin/ketersediaan">
        <label>
          Setelan
          <select name="suit" defaultValue={suit ?? ''}>
            <option value="">Semua setelan</option>
            {suits.map((s) => <option key={s.slug} value={s.slug}>{s.name}</option>)}
          </select>
        </label>
        <label>
          Mulai tanggal
          <input type="date" name="from" defaultValue={from} />
        </label>
        <button type="submit" className="button">Tampilkan</button>
      </form>

      <ul className="legend" aria-label="Keterangan warna">
        {['rent', 'held', 'late', 'clean', 'repair'].map((kind) => <li key={kind}><i className={kind} />{LABEL[kind]}</li>)}
      </ul>

      <div className="avail-wrap">
        <table className="avail">
          <caption className="sr">Jadwal setiap barang, {formatDate(from)} sampai {formatDate(days.at(-1))}</caption>
          <thead>
            <tr>
              <th scope="col">Barang</th>
              {days.map((day) => (
                <th key={day} scope="col" className={day === now ? 'today' : isSunday(day) ? 'closed' : undefined}>
                  <span>{weekday(day)}</span><strong>{Number(day.slice(8))}</strong>
                </th>
              ))}
            </tr>
          </thead>
          {groups.map((group) => (
            <tbody key={group.slug}>
              <tr className="suit-row">
                <th scope="colgroup" colSpan={DAYS + 1}>
                  <Link href={`/admin/setelan/${group.slug}`}>{group.name}</Link>
                </th>
              </tr>
              {group.garments.map((g) => (
                <tr key={g.id}>
                  <th scope="row">{KIND[g.kind]} {g.size}<small className="muted">{g.code}</small></th>
                  {rowSpans(g, blocks.filter((b) => b.garment_id === g.id), days, now).map((span) => {
                    if (!span.kind) {
                      return Array.from({ length: span.length }, (_, k) => (
                        <td key={span.index + k} className={days[span.index + k] === now ? 'today' : undefined} />
                      ));
                    }
                    const b = span.block;
                    const range = b ? `${formatShortDate(b.start)} sampai ${formatShortDate(b.last)}` : '';
                    return (
                      <td key={span.index ?? 'repair'} colSpan={span.length}>
                        {span.kind === 'repair' ? <span className="span repair">Perbaikan</span>
                          : span.kind === 'clean' ? <span className="span clean" title={`${LABEL.clean}, ${bookingCode(b.booking)}`}>{span.length > 1 ? 'Cuci' : ''}<span className="sr">{LABEL.clean}</span></span>
                          : (
                            <Link className={`span ${span.kind}`} href={`/admin/pesanan/${b.booking}`} title={`${bookingCode(b.booking)}, ${b.name}, ${range}`}
                              aria-label={`${LABEL[span.kind]}: ${b.name}, ${bookingCode(b.booking)}`}>
                              {span.length > 1 ? b.name.split(' ')[0] : bookingCode(b.booking).slice(-2)}
                            </Link>
                          )}
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          ))}
        </table>
      </div>
    </>
  );
}
