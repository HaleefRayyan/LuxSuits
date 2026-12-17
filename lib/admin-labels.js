// Shared by server and browser code: no database imports here.
import { SHOP } from './options.js';

export const STATUS = {
  held: 'Menunggu bayar',
  confirmed: 'Dikonfirmasi',
  picked_up: 'Sedang disewa',
  late: 'Terlambat kembali',
  returned: 'Selesai',
  expired: 'Kedaluwarsa',
  cancelled: 'Dibatalkan',
};

export const PAYMENT = {
  pending: 'Menunggu',
  paid: 'Lunas',
  failed: 'Gagal',
  refunded: 'Dikembalikan',
  partially_refunded: 'Dikembalikan sebagian',
};

export const PAYMENT_TYPE = {
  qris: 'QRIS',
  gopay: 'GoPay',
  shopeepay: 'ShopeePay',
  credit_card: 'Kartu kredit',
};

export const KIND = { jacket: 'Jas', trousers: 'Celana', vest: 'Rompi', shirt: 'Kemeja', shoes: 'Sepatu', accessory: 'Aksesori' };

export const CONDITION = { available: 'Siap disewa', repair: 'Perbaikan', retired: 'Tidak dipakai' };

export function bookingCode(id) {
  return `LX${String(id).padStart(5, '0')}`;
}

// What staff should treat the booking as: an unpaid hold that ran out has
// expired, and a rental past its return date is late.
export function effectiveStatus(booking, today) {
  if (booking.status === 'held' && Date.parse(booking.hold_expires_at) < Date.now()) return 'expired';
  if (booking.status === 'picked_up' && booking.return_date < today) return 'late';
  return booking.status;
}

export function bookingFees(booking) {
  if (booking.fulfillment !== 'delivery') return 0;
  return SHOP.deliveryFee + (booking.collection ? SHOP.collectionFee : 0);
}

export function bookingTotal(booking) {
  return booking.rental_total + bookingFees(booking) + booking.deposit_total;
}

export function formatTime(iso) {
  return new Intl.DateTimeFormat('id-ID', {
    day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit', timeZone: 'Asia/Jakarta',
  }).format(new Date(iso));
}

export function phoneDigits(phone) {
  return phone.replace(/\D/g, '').replace(/^0/, '62');
}

export function customerWhatsappUrl(phone, text) {
  return `https://wa.me/${phoneDigits(phone)}?text=${encodeURIComponent(text)}`;
}
