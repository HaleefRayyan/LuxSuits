const DAY = 86_400_000;

export function addDays(date, days) {
  return new Date(Date.parse(`${date}T00:00:00Z`) + days * DAY).toISOString().slice(0, 10);
}

// Booking closes 2 days before the event (WIB), so pickup is never today.
export function earliestEvent(now = new Date()) {
  const today = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Jakarta' }).format(now);
  return addDays(today, 2);
}

// Returns { date } or { error } for a ?date= value; {} when there is none.
export function parseEventDate(value, earliest = earliestEvent()) {
  if (!value) return {};
  const time = typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value)
    ? Date.parse(`${value}T00:00:00Z`) : NaN;
  if (Number.isNaN(time) || new Date(time).toISOString().slice(0, 10) !== value) {
    return { error: 'Tanggal tidak valid. Pilih lagi dari kalender.' };
  }
  if (value < earliest) return { error: `Pilih tanggal mulai ${formatDate(earliest)}.` };
  if (value > addDays(earliest, 365)) return { error: 'Pilih tanggal dalam satu tahun ke depan.' };
  return { date: value };
}

// 'Sabtu, 28 Februari 2027'
export function formatDate(date) {
  return new Intl.DateTimeFormat('id-ID', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' })
    .format(new Date(`${date}T00:00:00Z`));
}
