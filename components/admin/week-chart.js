'use client';

import { useId, useState } from 'react';
import { addDays } from '../../lib/dates.js';
import { formatPrice } from '../../lib/options.js';

const day = (date) => new Intl.DateTimeFormat('id-ID', { day: 'numeric', month: 'short', timeZone: 'UTC' })
  .format(new Date(`${date}T00:00:00Z`));
const range = (week) => `${day(week)} – ${day(addDays(week, 6))}`;

// 0, 500 rb, 1 jt, 1,5 jt
function tick(amount) {
  if (!amount) return '0';
  const n = (v) => new Intl.NumberFormat('id-ID', { maximumFractionDigits: 1 }).format(v);
  return amount >= 1_000_000 ? `${n(amount / 1_000_000)} jt` : `${n(amount / 1000)} rb`;
}

// A clean top for the axis with 2 to 4 steps: 1, 2, 2.5 or 5 times a power of ten.
function scale(peak) {
  if (peak <= 0) return { top: 1_000_000, step: 500_000 };
  const raw = peak / 3;
  const power = 10 ** Math.floor(Math.log10(raw));
  const step = [1, 2, 2.5, 5, 10].map((m) => m * power).find((s) => s >= raw);
  return { top: Math.ceil(peak / step) * step, step };
}

// Income per week as columns. Hover or focus a column for its week and amount;
// the table view lists every week.
export function WeekChart({ weeks }) {
  const [active, setActive] = useState(null);
  const [asTable, setAsTable] = useState(false);
  const id = useId();
  const peak = Math.max(0, ...weeks.map((w) => w.amount));
  const best = peak > 0 ? weeks.findIndex((w) => w.amount === peak) : -1;
  const { top, step } = scale(peak);
  const ticks = Array.from({ length: Math.round(top / step) + 1 }, (_, i) => i * step);
  const every = Math.ceil(weeks.length / 6);

  return (
    <div className="week-chart">
      {asTable ? (
        <table className="table">
          <caption className="sr">Pendapatan per minggu</caption>
          <thead><tr><th scope="col">Minggu</th><th scope="col" className="num">Pendapatan</th></tr></thead>
          <tbody>
            {weeks.map((w) => <tr key={w.week}><td>{range(w.week)}</td><td className="num">{formatPrice(w.amount)}</td></tr>)}
          </tbody>
        </table>
      ) : (
        <div className="wc" role="group" aria-label="Grafik pendapatan per minggu" onPointerLeave={() => setActive(null)}>
          <div className="wc-plot">
            {ticks.map((t) => (
              <div key={t} className="wc-tick" style={{ bottom: `${(t / top) * 100}%` }}><span>{tick(t)}</span></div>
            ))}
            <div className="wc-cols">
              {weeks.map((w, i) => (
                <button key={w.week} type="button" className="wc-col" aria-describedby={active === i ? id : undefined}
                  aria-label={`${range(w.week)}: ${formatPrice(w.amount)}`}
                  onPointerEnter={() => setActive(i)} onFocus={() => setActive(i)} onBlur={() => setActive(null)}
                  onKeyDown={(e) => e.key === 'Escape' && setActive(null)}>
                  <span className="wc-bar" style={{ height: `${(w.amount / top) * 100}%` }} />
                  {i === best && active === null && (
                    <span className="wc-peak" style={{ bottom: `calc(${(w.amount / top) * 100}% + .35rem)` }}>{formatPrice(w.amount)}</span>
                  )}
                  {active === i && (
                    <span id={id} role="tooltip" className="wc-tip" style={{ bottom: `calc(${(w.amount / top) * 100}% + .6rem)` }}>
                      <strong>{formatPrice(w.amount)}</strong>{range(w.week)}
                    </span>
                  )}
                </button>
              ))}
            </div>
          </div>
          <div className="wc-x" aria-hidden="true">
            {weeks.map((w, i) => <span key={w.week}>{i % every === 0 ? day(w.week) : ''}</span>)}
          </div>
        </div>
      )}
      <button type="button" className="link-button wc-toggle" onClick={() => setAsTable(!asTable)}>
        {asTable ? 'Lihat sebagai grafik' : 'Lihat sebagai tabel'}
      </button>
    </div>
  );
}
