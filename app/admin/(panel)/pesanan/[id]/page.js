import { notFound } from 'next/navigation';
import { BookingView } from '../../../../../components/admin/booking-view.js';
import { getBooking } from '../../../../../lib/admin.js';
import { bookingCode, effectiveStatus } from '../../../../../lib/admin-labels.js';
import { today } from '../../../../../lib/dates.js';
import { getRole } from '../../../../../lib/role.js';

export const dynamic = 'force-dynamic';

export async function generateMetadata({ params }) {
  const { id } = await params;
  return { title: `Pesanan ${/^\d+$/.test(id) ? bookingCode(id) : ''}` };
}

export default async function BookingPage({ params }) {
  const { id } = await params;
  const booking = await getBooking(id);
  if (!booking) notFound();
  const now = today();
  return <BookingView key={booking.id} booking={{ ...booking, state: effectiveStatus(booking, now) }} today={now} role={await getRole()} />;
}
