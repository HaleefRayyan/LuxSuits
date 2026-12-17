import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ReturnCheck } from '../../../../../components/admin/return-check.js';
import { StatusBadge } from '../../../../../components/admin/status-badge.js';
import { getBooking } from '../../../../../lib/admin.js';
import { bookingCode, effectiveStatus } from '../../../../../lib/admin-labels.js';
import { daysBetween, formatDate, today } from '../../../../../lib/dates.js';

export const dynamic = 'force-dynamic';

export const metadata = { title: 'Cek pengembalian' };

export default async function ReturnCheckPage({ params }) {
  const { id } = await params;
  const booking = await getBooking(id);
  if (!booking) notFound();
  const now = today();
  const state = effectiveStatus(booking, now);
  const open = state === 'picked_up' || state === 'late';

  return (
    <>
      <p className="crumb"><Link href="/admin/pengembalian">← Pengembalian</Link></p>
      <header className="admin-head">
        <div>
          <h1>Cek pengembalian</h1>
          <div className="status-line">
            <strong>{booking.name}</strong>
            <span className="code">{bookingCode(booking.id)}</span>
            <StatusBadge status={state} />
            <span className="muted">{booking.items[0]?.suit} · kembali {formatDate(booking.return_date)}</span>
          </div>
        </div>
      </header>
      {open
        ? <ReturnCheck booking={booking} lateDays={Math.max(0, daysBetween(booking.return_date, now))} />
        : (
          <div className="admin-empty">
            <p>Pesanan ini tidak sedang disewa, jadi tidak ada yang perlu dicek.</p>
            <Link className="button quiet" href={`/admin/pesanan/${booking.id}`}>Buka pesanan</Link>
          </div>
        )}
    </>
  );
}
