import { BookingStatus } from '../../../components/booking-status.js';

export const metadata = {
  title: 'Cek pesanan',
  description: 'Lihat status sewa Anda dengan kode pesanan dan nomor WhatsApp.',
  robots: { index: false, follow: true },
};

export default async function CheckBookingPage({ searchParams }) {
  const { kode } = await searchParams;
  return (
    <div className="wrap page">
      <BookingStatus code={typeof kode === 'string' ? kode.slice(0, 20) : ''} />
    </div>
  );
}
